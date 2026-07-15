import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { app, authHeader, loginAs, request, SEEDED } from "./helpers.js";

const SECRET = process.env.WHATSAPP_APP_SECRET!;

function sign(body: string) {
  return `sha256=${crypto.createHmac("sha256", SECRET).update(body).digest("hex")}`;
}

async function sendWebhook(payload: unknown) {
  const raw = JSON.stringify(payload);
  return request(app).post("/api/v1/whatsapp/webhook").set("X-Hub-Signature-256", sign(raw)).set("Content-Type", "application/json").send(raw);
}

describe("whatsapp interactive ledger flow", () => {
  it("replies with a LEDGER_QUERY intent and an interactive button when the farmer texts 'ledger'", async () => {
    const response = await sendWebhook({ mobile: SEEDED.farmer.mobile, body: "ledger", waMessageId: `wamid.ledger.${Date.now()}` });
    expect(response.status).toBe(201);
    expect(response.body.data.intent).toBe("LEDGER_QUERY");
    expect(response.body.data.responseBody).toContain("ledger");

    // The actual reply is dispatched as an OUTBOUND interactive message with the button attached.
    const dalal = await loginAs(SEEDED.dalal.mobile);
    const thread = await request(app).get(`/api/v1/whatsapp/messages/${SEEDED.farmer.mobile}`).set(authHeader(dalal.accessToken));
    const outbound = thread.body.data.filter((m: { direction: string }) => m.direction === "OUTBOUND").pop();
    expect(outbound.metadata.buttons).toEqual([{ id: "VIEW_LEDGER_PDF", title: "View Ledger PDF" }]);
  });

  it("also triggers LEDGER_QUERY from the numeric menu shortcut '1'", async () => {
    const response = await sendWebhook({ mobile: SEEDED.farmer.mobile, body: "1", waMessageId: `wamid.menu1.${Date.now()}` });
    expect(response.status).toBe(201);
    expect(response.body.data.intent).toBe("LEDGER_QUERY");
  });

  it("generates a working signed ledger PDF link when the button is tapped", async () => {
    const response = await sendWebhook({ mobile: SEEDED.farmer.mobile, buttonId: "VIEW_LEDGER_PDF", body: "View Ledger PDF", waMessageId: `wamid.btn.${Date.now()}` });
    expect(response.status).toBe(201);
    expect(response.body.data.intent).toBe("LEDGER_QUERY");

    const match = response.body.data.responseBody.match(/https?:\/\/\S+\/documents\/farmers\/[^?]+\?expires=(\d+)&sig=([a-f0-9]+)/);
    expect(match).not.toBeNull();
    const url = match![0];
    const path = url.replace(/^https?:\/\/[^/]+/, "");

    const pdfResponse = await request(app).get(path);
    expect(pdfResponse.status).toBe(200);
    expect(pdfResponse.headers["content-type"]).toBe("application/pdf");
  });

  it("rejects the ledger PDF route with a tampered signature", async () => {
    const response = await request(app).get("/api/v1/documents/farmers/anything/ledger.pdf").query({ expires: Date.now() + 60_000, sig: "0".repeat(64) });
    expect(response.status).toBe(401);
  });

  it("rejects the ledger PDF route once the signed link has expired", async () => {
    const response = await request(app).get("/api/v1/documents/farmers/anything/ledger.pdf").query({ expires: Date.now() - 1000, sig: "0".repeat(64) });
    expect(response.status).toBe(401);
  });

  it("rate-limits repeated ledger PDF button taps from the same number", async () => {
    const mobile = SEEDED.farmer.mobile;
    let lastResponseBody = "";
    for (let i = 0; i < 6; i++) {
      const response = await sendWebhook({ mobile, buttonId: "VIEW_LEDGER_PDF", body: "View Ledger PDF", waMessageId: `wamid.rl.${i}.${Date.now()}` });
      lastResponseBody = response.body.data.responseBody;
    }
    // Prior tests in this file already spent one of the 5 allotted requests for this mobile
    // number, so within 6 more calls the limiter must have kicked in at least once.
    expect(lastResponseBody).toContain("kalak");
  });
});
