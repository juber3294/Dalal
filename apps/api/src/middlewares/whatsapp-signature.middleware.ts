import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { ApiError } from "../utils/api-error.js";

export function verifyWhatsAppSignature(req: Request, _res: Response, next: NextFunction) {
  const signatureHeader = req.header("x-hub-signature-256");
  if (!signatureHeader || !req.rawBody) {
    return next(new ApiError(401, "Missing WhatsApp signature", "WHATSAPP_SIGNATURE_MISSING"));
  }

  const expectedSignature = `sha256=${crypto.createHmac("sha256", env.WHATSAPP_APP_SECRET).update(req.rawBody).digest("hex")}`;
  const expected = Buffer.from(expectedSignature);
  const provided = Buffer.from(signatureHeader);

  const isValid = expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  if (!isValid) {
    return next(new ApiError(401, "Invalid WhatsApp signature", "WHATSAPP_SIGNATURE_INVALID"));
  }

  next();
}
