import { describe, expect, it } from "vitest";
import { app, authHeader, loginAs, request, SEEDED } from "./helpers.js";

describe("arrival workflow", () => {
  it("creates a fast mandi arrival with piece unit and quick-entry metadata", async () => {
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const [farmers, products] = await Promise.all([
      request(app).get("/api/v1/farmers").set(authHeader(dalal.accessToken)),
      request(app).get("/api/v1/products").set(authHeader(dalal.accessToken))
    ]);

    const response = await request(app)
      .post("/api/v1/arrivals")
      .set(authHeader(dalal.accessToken))
      .send({
        farmerId: farmers.body.data[0].id,
        productId: products.body.data[0].id,
        quantity: 75,
        unit: "PIECE",
        quality: "GRADE_B",
        vehicleNumber: "GJ10AB1234",
        expectedPrice: 900,
        photoUrl: "https://example.com/maal.jpg",
        notes: "Quick line entry",
        arrivalTime: new Date().toISOString()
      });

    expect(response.status).toBe(201);
    expect(response.body.data.unit).toBe("PIECE");
    expect(response.body.data.qualityGrade).toBe("GRADE_B");
    expect(response.body.data.vehicleNumber).toBe("GJ10AB1234");
    expect(response.body.data.notes).toContain("Quick line entry");
    expect(response.body.data.notes).toContain("Expected price: Rs 900");
    expect(response.body.data.notes).toContain("Photo: https://example.com/maal.jpg");
  });
});
