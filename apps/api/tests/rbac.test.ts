import { describe, expect, it } from "vitest";
import { authHeader, loginAs, randomMobile, request, app, SEED_PASSWORD, SEEDED } from "./helpers.js";

describe("rbac / access control", () => {
  it("rejects anonymous access to /farmers", async () => {
    const response = await request(app).get("/api/v1/farmers");
    expect(response.status).toBe(401);
  });

  it("blocks a farmer from the admin users endpoint", async () => {
    const { accessToken } = await loginAs(SEEDED.farmer.mobile);
    const response = await request(app).get("/api/v1/admin/users").set(authHeader(accessToken));
    expect(response.status).toBe(403);
  });

  it("blocks a buyer from dalal-only farmer data", async () => {
    const { accessToken } = await loginAs(SEEDED.buyer.mobile);
    const response = await request(app).get("/api/v1/farmers").set(authHeader(accessToken));
    expect(response.status).toBe(403);
  });

  it("lets each seeded role load its own dashboard", async () => {
    const farmer = await loginAs(SEEDED.farmer.mobile);
    expect((await request(app).get("/api/v1/farmer/dashboard").set(authHeader(farmer.accessToken))).status).toBe(200);

    const buyer = await loginAs(SEEDED.buyer.mobile);
    expect((await request(app).get("/api/v1/buyer/dashboard").set(authHeader(buyer.accessToken))).status).toBe(200);

    const admin = await loginAs(SEEDED.superAdmin.mobile);
    expect((await request(app).get("/api/v1/admin/dashboard").set(authHeader(admin.accessToken))).status).toBe(200);
  });

  it("a buyer creating an order cannot impersonate another buyer via a spoofed buyerId", async () => {
    const buyer = await loginAs(SEEDED.buyer.mobile);
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const products = await request(app).get("/api/v1/products").set(authHeader(dalal.accessToken));
    const productId = products.body.data[0].id;

    const response = await request(app)
      .post("/api/v1/orders")
      .set(authHeader(buyer.accessToken))
      .send({
        buyerId: "some-other-buyer-id-not-mine",
        items: [{ productId, quantity: 5, expectedRate: 20 }]
      });

    expect(response.status).toBe(201);
    expect(response.body.data.buyerId).toBe(buyer.user.buyerId);
    expect(response.body.data.buyerId).not.toBe("some-other-buyer-id-not-mine");
  });

  it("isolates farmer data between two different dalals (cross-tenant IDOR)", async () => {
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

    const farmerMobile = randomMobile();
    const createFarmer = await request(app)
      .post("/api/v1/farmers")
      .set(authHeader(dalalA.accessToken))
      .send({ name: "Farmer Under Dalal A", mobile: farmerMobile, password: SEED_PASSWORD, village: "Village A" });
    expect(createFarmer.status).toBe(201);
    const farmerId = createFarmer.body.data.id;

    // A second, unrelated dalal must not be able to read dalal A's farmer by id.
    const dalalB = await loginAs(SEEDED.dalal.mobile);
    const crossTenantRead = await request(app).get(`/api/v1/farmers/${farmerId}`).set(authHeader(dalalB.accessToken));
    expect(crossTenantRead.status).toBe(404);

    // Dalal B's own farmer list must not include dalal A's farmer.
    const dalalBList = await request(app).get("/api/v1/farmers").set(authHeader(dalalB.accessToken));
    expect(dalalBList.body.data.some((farmer: { id: string }) => farmer.id === farmerId)).toBe(false);
  });
});
