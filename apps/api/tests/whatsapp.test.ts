import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { app, authHeader, loginAs, randomMobile, request, SEED_PASSWORD, SEEDED } from "./helpers.js";

const SECRET = process.env.WHATSAPP_APP_SECRET!;

function sign(body: string) {
  return `sha256=${crypto.createHmac("sha256", SECRET).update(body).digest("hex")}`;
}

describe("whatsapp webhook", () => {
  it("rejects a request with no signature header", async () => {
    const response = await request(app).post("/api/v1/whatsapp/webhook").send({ mobile: "9998887777", body: "hi" });
    expect(response.status).toBe(401);
  });

  it("rejects a request with an invalid signature", async () => {
    const response = await request(app)
      .post("/api/v1/whatsapp/webhook")
      .set("X-Hub-Signature-256", "sha256=0000000000000000000000000000000000000000000000000000000000000000")
      .send({ mobile: "9998887777", body: "hi" });
    expect(response.status).toBe(401);
  });

  it("accepts a correctly signed flattened payload", async () => {
    const payload = { mobile: "9998887777", body: "bhav su che", waMessageId: `wamid.${Date.now()}` };
    const raw = JSON.stringify(payload);
    const response = await request(app).post("/api/v1/whatsapp/webhook").set("X-Hub-Signature-256", sign(raw)).set("Content-Type", "application/json").send(raw);
    expect(response.status).toBe(201);
    expect(response.body.data.message.mobile).toBe(payload.mobile);
  });

  it("accepts a correctly signed payload in Meta's real webhook shape", async () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "1",
          changes: [
            {
              field: "messages",
              value: {
                messaging_product: "whatsapp",
                messages: [{ from: "919998887777", id: `wamid.${Date.now()}`, type: "text", text: { body: "rate su che" } }]
              }
            }
          ]
        }
      ]
    };
    const raw = JSON.stringify(payload);
    const response = await request(app).post("/api/v1/whatsapp/webhook").set("X-Hub-Signature-256", sign(raw)).set("Content-Type", "application/json").send(raw);
    expect(response.status).toBe(201);
    expect(response.body.data.message.mobile).toBe("919998887777");
  });

  it("creates an arrival from a dalal Gujarati WhatsApp command", async () => {
    const payload = { mobile: SEEDED.dalal.mobile, body: "Ahmed bhai na 30 katta dungri aavi gaya", waMessageId: `wamid.arrival.${Date.now()}` };
    const raw = JSON.stringify(payload);

    const response = await request(app).post("/api/v1/whatsapp/webhook").set("X-Hub-Signature-256", sign(raw)).set("Content-Type", "application/json").send(raw);

    expect(response.status).toBe(201);
    expect(response.body.data.responseBody).toContain("Maal entry thai gai");
    expect(response.body.data.message.metadata.automation.status).toBe("CREATED");

    const dalal = await loginAs(SEEDED.dalal.mobile, SEED_PASSWORD);
    const arrivals = await request(app).get("/api/v1/arrivals").set(authHeader(dalal.accessToken));
    const created = arrivals.body.data.find((arrival: { id: string }) => arrival.id === response.body.data.message.metadata.automation.arrivalId);
    expect(created.product.name).toBe("Onion");
    expect(Number(created.quantity)).toBe(30);
    expect(created.unit).toBe("BAG");
  });

  it("acks a Meta status-callback payload (no message content) without erroring", async () => {
    const payload = {
      object: "whatsapp_business_account",
      entry: [{ id: "1", changes: [{ field: "messages", value: { messaging_product: "whatsapp", statuses: [{ status: "delivered" }] } }] }]
    };
    const raw = JSON.stringify(payload);
    const response = await request(app).post("/api/v1/whatsapp/webhook").set("X-Hub-Signature-256", sign(raw)).set("Content-Type", "application/json").send(raw);
    expect(response.status).toBe(200);
  });
});

describe("whatsapp conversations (tenant isolation)", () => {
  it("never shows dalal A's messages to dalal B, and vice versa", async () => {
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

    const contactMobile = randomMobile();
    const send = await request(app)
      .post("/api/v1/whatsapp/send-message")
      .set(authHeader(dalalA.accessToken))
      .send({ receiver: contactMobile, message: "Hello from dalal A" });
    expect(send.status).toBe(201);

    // Dalal A sees their own conversation with this contact.
    const dalalAConversations = await request(app).get("/api/v1/whatsapp/conversations").set(authHeader(dalalA.accessToken));
    expect(dalalAConversations.body.data.some((c: { mobile: string }) => c.mobile === contactMobile)).toBe(true);

    const dalalAThread = await request(app).get(`/api/v1/whatsapp/messages/${contactMobile}`).set(authHeader(dalalA.accessToken));
    expect(dalalAThread.body.data.length).toBeGreaterThan(0);

    // Dalal B must not see any trace of dalal A's conversation.
    const dalalBConversations = await request(app).get("/api/v1/whatsapp/conversations").set(authHeader(dalalB.accessToken));
    expect(dalalBConversations.body.data.some((c: { mobile: string }) => c.mobile === contactMobile)).toBe(false);

    const dalalBThread = await request(app).get(`/api/v1/whatsapp/messages/${contactMobile}`).set(authHeader(dalalB.accessToken));
    expect(dalalBThread.body.data.length).toBe(0);

    const dalalBMessages = await request(app).get("/api/v1/whatsapp/messages").set(authHeader(dalalB.accessToken));
    expect(dalalBMessages.body.data.some((m: { mobile: string }) => m.mobile === contactMobile)).toBe(false);
  });
});
