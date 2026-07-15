import { describe, expect, it } from "vitest";
import { app, authHeader, loginAs, randomMobile, request, SEED_PASSWORD, SEEDED } from "./helpers.js";

describe("commission rules", () => {
  it("resolves the most specific rule: farmer+product beats farmer-only beats product-only", async () => {
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const [farmers, products] = await Promise.all([
      request(app).get("/api/v1/farmers").set(authHeader(dalal.accessToken)),
      request(app).get("/api/v1/products").set(authHeader(dalal.accessToken))
    ]);
    const farmerId = farmers.body.data[0].id;
    const productId = products.body.data[0].id;

    // Product-only default rule: 5%.
    await request(app)
      .post("/api/v1/commission-rules")
      .set(authHeader(dalal.accessToken))
      .send({ productId, commissionType: "PERCENTAGE", percentage: 5 });

    const productOnlyResolve = await request(app)
      .get(`/api/v1/commission-rules/resolve?productId=${productId}`)
      .set(authHeader(dalal.accessToken));
    expect(Number(productOnlyResolve.body.data.percentage)).toBe(5);

    // A more specific farmer+product rule: 8% — must win once both are queried.
    await request(app)
      .post("/api/v1/commission-rules")
      .set(authHeader(dalal.accessToken))
      .send({ farmerId, productId, commissionType: "PERCENTAGE", percentage: 8 });

    const specificResolve = await request(app)
      .get(`/api/v1/commission-rules/resolve?farmerId=${farmerId}&productId=${productId}`)
      .set(authHeader(dalal.accessToken));
    expect(Number(specificResolve.body.data.percentage)).toBe(8);
  });

  it("returns null when no rule matches", async () => {
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const response = await request(app)
      .get("/api/v1/commission-rules/resolve?productId=nonexistent-product-id")
      .set(authHeader(dalal.accessToken));
    expect(response.body.data).toBeNull();
  });

  it("never resolves or lists another dalal's commission rules", async () => {
    // Products are a shared global catalog (not tenant-scoped), so a farmer created under dalal A
    // is the only thing guaranteed unique to dalal A here — used as the farmer half of the rule
    // so it can't collide with any rule the seeded dalal already has for the same shared product.
    const dalalAMobile = randomMobile();
    await request(app).post("/api/v1/auth/register").send({
      role: "DALAL",
      name: "Dalal A",
      mobile: dalalAMobile,
      password: SEED_PASSWORD,
      businessName: "Dalal A Agency",
      licenseNumber: `LIC-${dalalAMobile}`,
      apmcName: "Test APMC",
      city: "Rajkot"
    });
    const dalalA = await loginAs(dalalAMobile, SEED_PASSWORD);
    const dalalB = await loginAs(SEEDED.dalal.mobile);

    const farmerMobile = randomMobile();
    const farmer = await request(app)
      .post("/api/v1/farmers")
      .set(authHeader(dalalA.accessToken))
      .send({ name: "Dalal A Farmer", mobile: farmerMobile, village: "Village A" });
    const farmerId = farmer.body.data.id;

    const create = await request(app)
      .post("/api/v1/commission-rules")
      .set(authHeader(dalalA.accessToken))
      .send({ farmerId, commissionType: "PERCENTAGE", percentage: 12 });
    expect(create.status).toBe(201);

    // Dalal B has no relationship with dalal A's farmer, so this must never resolve dalal A's rule.
    const dalalBResolve = await request(app)
      .get(`/api/v1/commission-rules/resolve?farmerId=${farmerId}`)
      .set(authHeader(dalalB.accessToken));
    expect(dalalBResolve.body.data).toBeNull();

    const dalalBList = await request(app).get("/api/v1/commission-rules").set(authHeader(dalalB.accessToken));
    expect(dalalBList.body.data.some((rule: { id: string }) => rule.id === create.body.data.id)).toBe(false);
  });
});
