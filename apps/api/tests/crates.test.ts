import { beforeAll, describe, expect, it } from "vitest";
import { authHeader, createArrival, loginAs, request, app, SEEDED } from "./helpers.js";

describe("crate/bardan ledger", () => {
  let dalalToken: string;

  beforeAll(async () => {
    dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
  });

  it("tracks issued/returned crate balances for a farmer", async () => {
    const { farmerId } = await createArrival(dalalToken);

    const issue = await request(app)
      .post("/api/v1/crates")
      .set(authHeader(dalalToken))
      .send({ farmerId, direction: "ISSUED_TO_FARMER", quantity: 20 });
    expect(issue.status).toBe(201);

    const partialReturn = await request(app)
      .post("/api/v1/crates")
      .set(authHeader(dalalToken))
      .send({ farmerId, direction: "RETURNED_BY_FARMER", quantity: 5 });
    expect(partialReturn.status).toBe(201);

    const balances = await request(app).get("/api/v1/crates/balances").set(authHeader(dalalToken));
    const farmerBalance = balances.body.data.farmers.find((entry: { farmerId: string }) => entry.farmerId === farmerId);
    expect(farmerBalance.balance).toBe(15);
  });

  it("rejects a return that exceeds the outstanding balance", async () => {
    const { farmerId } = await createArrival(dalalToken);
    await request(app).post("/api/v1/crates").set(authHeader(dalalToken)).send({ farmerId, direction: "ISSUED_TO_FARMER", quantity: 10 });

    const overReturn = await request(app)
      .post("/api/v1/crates")
      .set(authHeader(dalalToken))
      .send({ farmerId, direction: "RETURNED_BY_FARMER", quantity: 11 });
    expect(overReturn.status).toBe(422);
  });

  it("tracks buyer crate balances independently from farmer balances", async () => {
    const { buyerId } = await createArrival(dalalToken);

    await request(app).post("/api/v1/crates").set(authHeader(dalalToken)).send({ buyerId, direction: "ISSUED_TO_BUYER", quantity: 8 });
    await request(app).post("/api/v1/crates").set(authHeader(dalalToken)).send({ buyerId, direction: "RETURNED_BY_BUYER", quantity: 3 });

    const balances = await request(app).get("/api/v1/crates/balances").set(authHeader(dalalToken));
    const buyerBalance = balances.body.data.buyers.find((entry: { buyerId: string }) => entry.buyerId === buyerId);
    expect(buyerBalance.balance).toBe(5);
  });

  it("rejects a transaction with a farmerId/direction mismatch", async () => {
    const { farmerId } = await createArrival(dalalToken);
    const response = await request(app)
      .post("/api/v1/crates")
      .set(authHeader(dalalToken))
      .send({ farmerId, direction: "ISSUED_TO_BUYER", quantity: 5 });
    expect(response.status).toBe(422);
  });

  it("rejects a transaction with both farmerId and buyerId set", async () => {
    const { farmerId, buyerId } = await createArrival(dalalToken);
    const response = await request(app)
      .post("/api/v1/crates")
      .set(authHeader(dalalToken))
      .send({ farmerId, buyerId, direction: "ISSUED_TO_FARMER", quantity: 5 });
    expect(response.status).toBe(422);
  });
});
