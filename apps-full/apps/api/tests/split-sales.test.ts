import { beforeAll, describe, expect, it } from "vitest";
import { authHeader, createArrival, createBuyer, loginAs, request, app, SEEDED } from "./helpers.js";

async function arrivalStatus(dalalToken: string, arrivalId: string) {
  const list = await request(app).get("/api/v1/arrivals").set(authHeader(dalalToken));
  const arrival = list.body.data.find((item: { id: string }) => item.id === arrivalId);
  return arrival?.status as string | undefined;
}

describe("split sales", () => {
  let dalalToken: string;

  beforeAll(async () => {
    dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
  });

  it("allows two sales against the same arrival while quantity remains, and flips status to PARTIALLY_SOLD then SOLD", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 100);
    const secondBuyerId = await createBuyer(dalalToken);

    const first = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId, quantity: 40, sellingRate: 20, commissionRate: 5, expenses: [] });
    expect(first.status).toBe(201);
    expect(await arrivalStatus(dalalToken, arrivalId)).toBe("PARTIALLY_SOLD");

    const second = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId: secondBuyerId, quantity: 40, sellingRate: 22, commissionRate: 5, expenses: [] });
    expect(second.status).toBe(201);
    expect(await arrivalStatus(dalalToken, arrivalId)).toBe("PARTIALLY_SOLD");

    // 20kg remaining — a request for more than that must be rejected.
    const tooMuch = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId: secondBuyerId, quantity: 30, sellingRate: 20, commissionRate: 5, expenses: [] });
    expect(tooMuch.status).toBe(422);

    // Exactly the remainder should succeed and complete the arrival.
    const final = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId: secondBuyerId, quantity: 20, sellingRate: 20, commissionRate: 5, expenses: [] });
    expect(final.status).toBe(201);
    expect(await arrivalStatus(dalalToken, arrivalId)).toBe("SOLD");

    // Now fully sold — even a tiny additional sale is rejected.
    const afterSold = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId: secondBuyerId, quantity: 1, sellingRate: 20, commissionRate: 5, expenses: [] });
    expect(afterSold.status).toBe(409);
  });

  it("does not allow concurrent split sales to jointly oversell an arrival", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 100);
    const secondBuyerId = await createBuyer(dalalToken);

    // Two concurrent 60kg sales against a 100kg arrival — at most one can succeed.
    const [a, b] = await Promise.all([
      request(app).post("/api/v1/sales").set(authHeader(dalalToken)).send({ arrivalId, buyerId, quantity: 60, sellingRate: 20, commissionRate: 5, expenses: [] }),
      request(app).post("/api/v1/sales").set(authHeader(dalalToken)).send({ arrivalId, buyerId: secondBuyerId, quantity: 60, sellingRate: 20, commissionRate: 5, expenses: [] })
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 422]);

    const sales = await request(app).get("/api/v1/sales").set(authHeader(dalalToken));
    const totalSold = sales.body.data
      .filter((sale: { arrivalId: string }) => sale.arrivalId === arrivalId)
      .reduce((sum: number, sale: { quantity: string }) => sum + Number(sale.quantity), 0);
    expect(totalSold).toBeLessThanOrEqual(100);
  });
});
