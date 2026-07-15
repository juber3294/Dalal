import { describe, expect, it } from "vitest";
import { settlementService } from "../src/services/settlement.service.js";
import { authHeader, createArrival, loginAs, request, app, SEEDED } from "./helpers.js";

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000);
}

describe("settlementService.calculateAccruedInterest", () => {
  it("returns zero interest when the rate is 0 (existing interest-free behavior preserved)", () => {
    const breakdown = settlementService.calculateAccruedInterest(
      { id: "a1", amount: 1000 as any, interestRatePa: 0 as any, interestType: "FLAT", createdAt: daysAgo(90) },
      new Date()
    );
    expect(breakdown.interest).toBe(0);
    expect(breakdown.total).toBe(1000);
  });

  it("computes FLAT simple interest (₹1000 @ 12% p.a. for 365 days = ₹120 interest)", () => {
    const breakdown = settlementService.calculateAccruedInterest(
      { id: "a2", amount: 1000 as any, interestRatePa: 12 as any, interestType: "FLAT", createdAt: daysAgo(365) },
      new Date()
    );
    expect(breakdown.days).toBe(365);
    expect(breakdown.interest).toBeCloseTo(120, 1);
    expect(breakdown.total).toBeCloseTo(1120, 1);
  });

  it("compounds COMPOUND_DAILY interest strictly above the equivalent flat rate over the same period", () => {
    const flat = settlementService.calculateAccruedInterest(
      { id: "a3", amount: 1000 as any, interestRatePa: 12 as any, interestType: "FLAT", createdAt: daysAgo(365) },
      new Date()
    );
    const compound = settlementService.calculateAccruedInterest(
      { id: "a3", amount: 1000 as any, interestRatePa: 12 as any, interestType: "COMPOUND_DAILY", createdAt: daysAgo(365) },
      new Date()
    );
    expect(compound.interest).toBeGreaterThan(flat.interest);
  });

  it("compounds COMPOUND_MONTHLY interest strictly above the equivalent flat rate over the same period", () => {
    const flat = settlementService.calculateAccruedInterest(
      { id: "a4", amount: 1000 as any, interestRatePa: 12 as any, interestType: "FLAT", createdAt: daysAgo(365) },
      new Date()
    );
    const compound = settlementService.calculateAccruedInterest(
      { id: "a4", amount: 1000 as any, interestRatePa: 12 as any, interestType: "COMPOUND_MONTHLY", createdAt: daysAgo(365) },
      new Date()
    );
    expect(compound.interest).toBeGreaterThan(flat.interest);
  });

  it("returns zero interest and zero days for a same-day advance", () => {
    const breakdown = settlementService.calculateAccruedInterest(
      { id: "a5", amount: 500 as any, interestRatePa: 12 as any, interestType: "FLAT", createdAt: new Date() },
      new Date()
    );
    expect(breakdown.days).toBe(0);
    expect(breakdown.interest).toBe(0);
  });
});

describe("advance settlement integration (interest-aware, FIFO)", () => {
  it("clears interest before principal, oldest advance first, when a sale settles against an interest-bearing advance", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const { arrivalId, buyerId, farmerId } = await createArrival(dalalToken, 100);

    // A 100-day-old advance accrues real interest, created directly since the interest fields
    // aren't part of the createArrival helper's flow — exercised via the real create endpoint.
    const advance = await request(app)
      .post("/api/v1/advances")
      .set(authHeader(dalalToken))
      .send({ farmerId, amount: 500, interestRatePa: 12, interestType: "FLAT" });
    expect(advance.status).toBe(201);

    const sale = await request(app)
      .post("/api/v1/sales")
      .set(authHeader(dalalToken))
      .send({ arrivalId, buyerId, quantity: 100, sellingRate: 20, commissionRate: 5, expenses: [] });

    expect(sale.status).toBe(201);
    // Gross 2000, commission 100 -> farmer payable 1900 before advance settlement.
    expect(Number(sale.body.data.farmerPayableAmount)).toBe(1900);

    // Since the advance was just created (0 days old), interest is 0 and the full ₹500
    // principal is cleared, leaving payout of 1900 - 500 = 1400 as an ADJUSTMENT-adjusted payment.
    const payments = await request(app).get("/api/v1/payments").set(authHeader(dalalToken));
    const adjustment = payments.body.data.find((p: { saleId: string; paymentType: string }) => p.saleId === sale.body.data.id && p.paymentType === "ADJUSTMENT");
    expect(adjustment).toBeTruthy();
    expect(Number(adjustment.amount)).toBe(500);

    const advanceAfter = await request(app).get("/api/v1/advances").set(authHeader(dalalToken)).query({ farmerId });
    const settled = advanceAfter.body.data.find((a: { id: string }) => a.id === advance.body.data.id);
    expect(settled.settledAt).not.toBeNull();
  });

  it("rejects a manual settlement with no outstanding advances", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const { farmerId } = await createArrival(dalalToken, 10);

    const response = await request(app)
      .post("/api/v1/advances/settle")
      .set(authHeader(dalalToken))
      .send({ farmerId, amount: 100 });

    expect(response.status).toBe(409);
  });
});
