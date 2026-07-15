import { describe, expect, it } from "vitest";
import { authHeader, createArrival, loginAs, randomMobile, request, app, SEEDED } from "./helpers.js";

function uid(label: string) {
  return `${label}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

describe("offline sync batch endpoint", () => {
  it("processes a batch of mutations and returns per-mutation results", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const products = await request(app).get("/api/v1/products").set(authHeader(dalalToken));
    const productId = products.body.data[0].id;

    const farmer = await request(app)
      .post("/api/v1/farmers")
      .set(authHeader(dalalToken))
      .send({ name: "Sync Farmer", mobile: randomMobile(), village: "Sync Village" });

    const response = await request(app)
      .post("/api/v1/sync/batch")
      .set(authHeader(dalalToken))
      .send({
        mutations: [
          {
            entity: "arrival",
            clientMutationId: uid("cm-arrival"),
            payload: {
              farmerId: farmer.body.data.id,
              productId,
              quantity: 25,
              unit: "KG",
              quality: "GRADE_A",
              arrivalTime: new Date().toISOString()
            }
          },
          {
            entity: "advance",
            clientMutationId: uid("cm-advance"),
            payload: { farmerId: farmer.body.data.id, amount: 500 }
          }
        ]
      });

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data.every((r: { status: string }) => r.status === "success")).toBe(true);
    expect(response.body.data[0].data.quantity).toBe("25");
    expect(response.body.data[1].data.amount).toBe("500");
  });

  it("keeps unrelated mutations succeeding even when one in the batch fails validation", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const { farmerId } = await createArrival(dalalToken, 10);

    const response = await request(app)
      .post("/api/v1/sync/batch")
      .set(authHeader(dalalToken))
      .send({
        mutations: [
          { entity: "advance", clientMutationId: uid("cm-fail"), payload: { farmerId: "does-not-exist", amount: 100 } },
          { entity: "advance", clientMutationId: uid("cm-ok"), payload: { farmerId, amount: 200 } }
        ]
      });

    expect(response.status).toBe(200);
    expect(response.body.data[0].status).toBe("error");
    expect(response.body.data[1].status).toBe("success");
  });

  it("is idempotent: replaying the same clientMutationId returns the original row instead of duplicating it", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const { farmerId } = await createArrival(dalalToken, 10);

    const payload = { mutations: [{ entity: "advance", clientMutationId: uid("cm-idem"), payload: { farmerId, amount: 300 } }] };

    const first = await request(app).post("/api/v1/sync/batch").set(authHeader(dalalToken)).send(payload);
    const second = await request(app).post("/api/v1/sync/batch").set(authHeader(dalalToken)).send(payload);

    expect(first.body.data[0].status).toBe("success");
    expect(second.body.data[0].status).toBe("success");
    expect(second.body.data[0].data.id).toBe(first.body.data[0].data.id);

    const advances = await request(app).get("/api/v1/advances").set(authHeader(dalalToken)).query({ farmerId });
    const matching = advances.body.data.filter((a: { id: string }) => a.id === first.body.data[0].data.id);
    expect(matching).toHaveLength(1);
  });

  it("rejects a batch larger than the configured cap", async () => {
    const dalalToken = (await loginAs(SEEDED.dalal.mobile)).accessToken;
    const mutations = Array.from({ length: 201 }, (_, i) => ({
      entity: "advance",
      clientMutationId: uid(`cm-cap-${i}`),
      payload: { farmerId: "x", amount: 1 }
    }));

    const response = await request(app).post("/api/v1/sync/batch").set(authHeader(dalalToken)).send({ mutations });
    expect(response.status).toBe(422);
  });
});
