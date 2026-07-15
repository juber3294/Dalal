import { describe, expect, it } from "vitest";
import { prisma } from "../src/config/prisma.js";
import { authHeader, loginAs, randomMobile, request, app, SEED_PASSWORD, SEEDED } from "./helpers.js";

describe("auth", () => {
  it("rejects an invalid login payload with 422", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({ mobile: "123" });
    expect(response.status).toBe(422);
  });

  it("rejects a wrong password with 401", async () => {
    const response = await request(app).post("/api/v1/auth/login").send({ mobile: SEEDED.dalal.mobile, password: "wrong-password-123" });
    expect(response.status).toBe(401);
  });

  it("logs in seeded dalal, farmer, buyer, and super admin", async () => {
    for (const account of [SEEDED.dalal, SEEDED.farmer, SEEDED.buyer, SEEDED.superAdmin]) {
      const { accessToken } = await loginAs(account.mobile, account.password);
      expect(accessToken).toBeTruthy();
    }
  });

  it("sets the refresh token as an httpOnly cookie and does not return it in the JSON body", async () => {
    const response = await request(app).post("/api/v1/auth/login").send(SEEDED.dalal);
    expect(response.body.data.refreshToken).toBeUndefined();
    const setCookie = response.headers["set-cookie"]?.[0] ?? "";
    expect(setCookie).toContain("apmc_rt=");
    expect(setCookie.toLowerCase()).toContain("httponly");
  });

  it("refreshes using only the cookie, and rejects refresh with no cookie", async () => {
    const { agent } = await loginAs(SEEDED.dalal.mobile);
    const refreshed = await agent.post("/api/v1/auth/refresh-token");
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.accessToken).toBeTruthy();

    const noCookie = await request(app).post("/api/v1/auth/refresh-token");
    expect(noCookie.status).toBe(401);
  });

  it("logout clears the session: refresh no longer works afterwards", async () => {
    const { agent, accessToken } = await loginAs(SEEDED.buyer.mobile);
    const dashboard = await agent.get("/api/v1/buyer/dashboard").set(authHeader(accessToken));
    expect(dashboard.status).toBe(200);

    await agent.post("/api/v1/auth/logout").set(authHeader(accessToken));

    const refreshAfterLogout = await agent.post("/api/v1/auth/refresh-token");
    expect(refreshAfterLogout.status).toBe(401);
  });

  it("rejects a malformed/invalid access token with 401, not 500", async () => {
    const response = await request(app).get("/api/v1/buyer/dashboard").set("Authorization", "Bearer not-a-real-jwt");
    expect(response.status).toBe(401);
  });

  it("rejects login for a soft-deleted user", async () => {
    const mobile = randomMobile();
    await request(app).post("/api/v1/auth/register").send({
      role: "FARMER",
      name: "Soft Deleted Farmer",
      mobile,
      password: SEED_PASSWORD,
      village: "Test Village"
    });
    await prisma.user.update({ where: { mobile }, data: { deletedAt: new Date() } });

    const response = await request(app).post("/api/v1/auth/login").send({ mobile, password: SEED_PASSWORD });
    expect(response.status).toBe(401);
  });

  it("rejects login and refresh for a disabled (INACTIVE) user", async () => {
    const mobile = randomMobile();
    await request(app).post("/api/v1/auth/register").send({
      role: "FARMER",
      name: "Disabled Farmer",
      mobile,
      password: SEED_PASSWORD,
      village: "Test Village"
    });
    const { agent } = await loginAs(mobile, SEED_PASSWORD);

    await prisma.user.update({ where: { mobile }, data: { status: "INACTIVE" } });

    const loginAttempt = await request(app).post("/api/v1/auth/login").send({ mobile, password: SEED_PASSWORD });
    expect(loginAttempt.status).toBe(401);

    const refreshAttempt = await agent.post("/api/v1/auth/refresh-token");
    expect(refreshAttempt.status).toBe(401);
  });

  it("rate limits repeated bad login attempts", async () => {
    const attempts = await Promise.all(
      Array.from({ length: 25 }, () => request(app).post("/api/v1/auth/login").send({ mobile: SEEDED.dalal.mobile, password: "wrong" }))
    );
    expect(attempts.some((response) => response.status === 429)).toBe(true);
  });
});
