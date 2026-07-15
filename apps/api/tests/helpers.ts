import request from "supertest";
import { app } from "../src/app.js";

export const SEED_PASSWORD = "Password@123";

export const SEEDED = {
  superAdmin: { mobile: "9999999999", password: SEED_PASSWORD },
  dalal: { mobile: "9876543210", password: SEED_PASSWORD },
  farmer: { mobile: "9825000001", password: SEED_PASSWORD },
  buyer: { mobile: "9825000002", password: SEED_PASSWORD }
};

type LoginResult = {
  agent: ReturnType<typeof request.agent>;
  accessToken: string;
  user: { id: string; name: string; role: string; dalalId?: string; farmerId?: string; buyerId?: string };
};

/** Logs in via a fresh cookie-jar-backed agent so the refresh cookie carries across requests. */
export async function loginAs(mobile: string, password = SEED_PASSWORD): Promise<LoginResult> {
  const agent = request.agent(app);
  const response = await agent.post("/api/v1/auth/login").send({ mobile, password });
  if (response.status !== 200) {
    throw new Error(`Login failed for ${mobile}: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return { agent, accessToken: response.body.data.accessToken, user: response.body.data.user };
}

export function authHeader(accessToken: string) {
  return { Authorization: `Bearer ${accessToken}` };
}

export { app, request };

export function randomMobile() {
  const nineDigits = Math.floor(100000000 + Math.random() * 900000000);
  return `9${nineDigits}`;
}

/** Creates a fresh farmer + buyer + arrival (default 50kg onion) as the given dalal for a test. */
export async function createArrival(dalalToken: string, quantity = 50) {
  const products = await request(app).get("/api/v1/products").set(authHeader(dalalToken));
  const productId = products.body.data[0].id;

  const farmer = await request(app)
    .post("/api/v1/farmers")
    .set(authHeader(dalalToken))
    .send({ name: "Test Farmer", mobile: randomMobile(), village: "Test Village" });

  const buyer = await request(app)
    .post("/api/v1/buyers")
    .set(authHeader(dalalToken))
    .send({ name: "Test Buyer", mobile: randomMobile(), businessName: "Test Traders", businessType: "TRADER" });

  const arrival = await request(app)
    .post("/api/v1/arrivals")
    .set(authHeader(dalalToken))
    .send({ farmerId: farmer.body.data.id, productId, quantity, unit: "KG", quality: "GRADE_A", arrivalTime: new Date().toISOString() });

  return { arrivalId: arrival.body.data.id as string, farmerId: farmer.body.data.id as string, buyerId: buyer.body.data.id as string, productId };
}

/** Creates a second buyer under the same dalal, for split-sale tests needing distinct buyers. */
export async function createBuyer(dalalToken: string) {
  const buyer = await request(app)
    .post("/api/v1/buyers")
    .set(authHeader(dalalToken))
    .send({ name: "Second Test Buyer", mobile: randomMobile(), businessName: "Second Test Traders", businessType: "TRADER" });
  return buyer.body.data.id as string;
}
