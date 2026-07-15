import { describe, expect, it } from "vitest";
import { authHeader, loginAs, request, app, SEEDED } from "./helpers.js";

describe("order workflow", () => {
  it("buyer creates an order, and the owning dalal can accept it", async () => {
    const buyer = await loginAs(SEEDED.buyer.mobile);
    const dalal = await loginAs(SEEDED.dalal.mobile);

    const products = await request(app).get("/api/v1/products").set(authHeader(dalal.accessToken));
    const productId = products.body.data[0].id;

    const createResponse = await request(app)
      .post("/api/v1/orders")
      .set(authHeader(buyer.accessToken))
      .send({ buyerId: buyer.user.buyerId, items: [{ productId, quantity: 10, expectedRate: 18 }] });
    expect(createResponse.status).toBe(201);
    expect(createResponse.body.data.status).toBe("CREATED");

    const acceptResponse = await request(app)
      .patch(`/api/v1/orders/${createResponse.body.data.id}/status`)
      .set(authHeader(dalal.accessToken))
      .send({ status: "ACCEPTED" });
    expect(acceptResponse.status).toBe(200);
    expect(acceptResponse.body.data.status).toBe("ACCEPTED");
  });

  it("a buyer cannot modify another buyer's order", async () => {
    const buyer = await loginAs(SEEDED.buyer.mobile);
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const products = await request(app).get("/api/v1/products").set(authHeader(dalal.accessToken));
    const productId = products.body.data[0].id;

    const order = await request(app)
      .post("/api/v1/orders")
      .set(authHeader(buyer.accessToken))
      .send({ buyerId: buyer.user.buyerId, items: [{ productId, quantity: 5, expectedRate: 18 }] });

    const otherBuyerMobile = `9${Math.floor(100000000 + Math.random() * 900000000)}`;
    await request(app).post("/api/v1/auth/register").send({
      role: "BUYER",
      name: "Other Buyer",
      mobile: otherBuyerMobile,
      password: "Password@123",
      businessName: "Other Traders",
      businessType: "TRADER"
    });
    const otherBuyer = await loginAs(otherBuyerMobile, "Password@123");

    const response = await request(app)
      .patch(`/api/v1/orders/${order.body.data.id}/status`)
      .set(authHeader(otherBuyer.accessToken))
      .send({ status: "CANCELLED" });
    expect(response.status).toBe(403);
  });
});
