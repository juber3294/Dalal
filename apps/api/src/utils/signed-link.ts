import crypto from "node:crypto";
import { env } from "../config/env.js";

/**
 * Short-lived HMAC-signed links for resources a WhatsApp user needs to open without a bearer
 * token (they never log into the web app). Signed with WHATSAPP_APP_SECRET since that secret is
 * already provisioned for this exact "trust something from the WhatsApp flow" purpose.
 */
export function signResourceLink(resourceId: string, ttlMs = 15 * 60_000) {
  const expires = Date.now() + ttlMs;
  const signature = hmac(resourceId, expires);
  return { expires, signature };
}

export function verifyResourceLink(resourceId: string, expires: number, signature: string) {
  if (!Number.isFinite(expires) || Date.now() > expires) return false;
  const expected = Buffer.from(hmac(resourceId, expires));
  const provided = Buffer.from(signature);
  return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
}

function hmac(resourceId: string, expires: number) {
  return crypto.createHmac("sha256", env.WHATSAPP_APP_SECRET).update(`${resourceId}.${expires}`).digest("hex");
}
