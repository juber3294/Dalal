import { beforeAll, describe, expect, it } from "vitest";
import { authHeader, createArrival, loginAs, request, app, SEEDED } from "./helpers.js";

type SaleResult = { id: string; totalAmount: string; commissionAmount: string; farmerPayableAmount: string };

async function createFreshSale(dalalToken: string) {
  const { arrivalId, buyerId } = await createArrival(dalalToken, 50);
  const sale = await request(app)
    .post("/api/v1/sales")
    .set(authHeader(dalalToken))
    .send({ arrivalId, buyerId, quantity: 50, sellingRate: 20, commissionRate: 5, expenses: [{ label: "Loading", amount: 25 }] });

  return sale.body.data as SaleResult;
}

describe("financial calculations and payments", () => {
  let dalalToken: string;

  beforeAll(async () => {
    dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
  });

  it("computes gross, commission, and farmer payable correctly (50 x 20, 5% commission, 25 expense)", async () => {
    const sale = await createFreshSale(dalalToken);
    expect(Number(sale.totalAmount)).toBe(1000);
    expect(Number(sale.commissionAmount)).toBe(50);
    expect(Number(sale.farmerPayableAmount)).toBe(925);
  });

  it("rejects a payment that exceeds the outstanding balance", async () => {
    const sale = await createFreshSale(dalalToken);
    const response = await request(app)
      .post("/api/v1/payments")
      .set(authHeader(dalalToken))
      .send({ saleId: sale.id, amount: 1000, paymentType: "CASH", party: "FARMER" });
    expect(response.status).toBe(422);
  });

  it("records a partial payment and reflects it in the outstanding balance", async () => {
    const sale = await createFreshSale(dalalToken);
    const response = await request(app)
      .post("/api/v1/payments")
      .set(authHeader(dalalToken))
      .send({ saleId: sale.id, amount: 400, paymentType: "CASH", party: "FARMER" });
    expect(response.status).toBe(201);
    expect(Number(response.body.data.amount)).toBe(400);

    const secondPayment = await request(app)
      .post("/api/v1/payments")
      .set(authHeader(dalalToken))
      .send({ saleId: sale.id, amount: 525, paymentType: "CASH", party: "FARMER" });
    expect(secondPayment.status).toBe(201);

    const overOutstanding = await request(app)
      .post("/api/v1/payments")
      .set(authHeader(dalalToken))
      .send({ saleId: sale.id, amount: 1, paymentType: "CASH", party: "FARMER" });
    expect(overOutstanding.status).toBe(422);
  });

  it("returns the same payment for a repeated Idempotency-Key instead of creating a duplicate", async () => {
    const sale = await createFreshSale(dalalToken);
    const key = `idem-${sale.id}`;
    const payload = { saleId: sale.id, amount: 200, paymentType: "CASH", party: "FARMER" as const };

    const first = await request(app).post("/api/v1/payments").set(authHeader(dalalToken)).set("Idempotency-Key", key).send(payload);
    const second = await request(app).post("/api/v1/payments").set(authHeader(dalalToken)).set("Idempotency-Key", key).send(payload);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);
    expect(second.body.data.id).toBe(first.body.data.id);

    // Sale creation itself seeds two PENDING placeholder payment rows (farmer payable + buyer
    // gross); only count actually-recorded PAID payments toward the idempotency check.
    const all = await request(app).get("/api/v1/payments").set(authHeader(dalalToken));
    const matching = all.body.data.filter((payment: { saleId: string; status: string }) => payment.saleId === sale.id && payment.status === "PAID");
    expect(matching).toHaveLength(1);
  });

  it("does not allow concurrent payments to jointly overpay the outstanding balance", async () => {
    const sale = await createFreshSale(dalalToken);
    // Farmer payable is 925; fire two concurrent 600 payments — at most one should succeed.
    const [a, b] = await Promise.all([
      request(app).post("/api/v1/payments").set(authHeader(dalalToken)).send({ saleId: sale.id, amount: 600, paymentType: "CASH", party: "FARMER" }),
      request(app).post("/api/v1/payments").set(authHeader(dalalToken)).send({ saleId: sale.id, amount: 600, paymentType: "CASH", party: "FARMER" })
    ]);

    const statuses = [a.status, b.status].sort();
    expect(statuses).toEqual([201, 422]);

    const all = await request(app).get("/api/v1/payments").set(authHeader(dalalToken));
    const total = all.body.data
      .filter((payment: { saleId: string; status: string }) => payment.saleId === sale.id && payment.status === "PAID")
      .reduce((sum: number, payment: { amount: string }) => sum + Number(payment.amount), 0);
    expect(total).toBeLessThanOrEqual(925);
  });

  it("converts a per-mann rate to per-kg for pricing (₹400/mann on 100kg = ₹2000 gross)", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 100);
    const sale = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId, quantity: 100, sellingRate: 400, rateUnit: "MANN", commissionRate: 5, expenses: [] });

    expect(sale.status).toBe(201);
    expect(Number(sale.body.data.totalAmount)).toBe(2000);
  });

  it("deducts container tare weight from gross weight before pricing (200kg, 10 crates x 2kg tare -> 180kg billable)", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 200);
    const sale = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId, quantity: 200, sellingRate: 10, containerCount: 10, tareWeightPerContainerKg: 2, commissionRate: 5, expenses: [] });

    expect(sale.status).toBe(201);
    expect(Number(sale.body.data.totalAmount)).toBe(1800);
  });

  it("applies wastage percent on top of tare deduction (180kg net, 2% wastage -> 176.4kg billable)", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 200);
    const sale = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({
        arrivalId,
        buyerId,
        quantity: 200,
        sellingRate: 10,
        containerCount: 10,
        tareWeightPerContainerKg: 2,
        wastagePercent: 2,
        commissionRate: 5,
        expenses: []
      });

    expect(sale.status).toBe(201);
    expect(Number(sale.body.data.totalAmount)).toBe(1764);
  });

  it("rejects a sale where tare deduction consumes the entire gross quantity", async () => {
    const { arrivalId, buyerId } = await createArrival(dalalToken, 20);
    const sale = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId, quantity: 20, sellingRate: 10, containerCount: 10, tareWeightPerContainerKg: 2, commissionRate: 5, expenses: [] });

    expect(sale.status).toBe(422);
  });
});
