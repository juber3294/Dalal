import type { Request, Response } from "express";
import { documentService } from "../services/document.service.js";
import { verifyResourceLink } from "../utils/signed-link.js";
import { checkRateLimit } from "../utils/rate-limiter.js";
import { ApiError } from "../utils/api-error.js";

export const documentController = {
  async farmerReceipt(req: Request, res: Response) {
    const pdf = await documentService.farmerReceipt(req.user?.dalalId, String(req.params.saleId));
    res.header("Content-Type", "application/pdf");
    res.attachment(`farmer-receipt-${req.params.saleId}.pdf`);
    return res.send(pdf);
  },

  async buyerInvoice(req: Request, res: Response) {
    const pdf = await documentService.buyerInvoice(req.user?.dalalId, String(req.params.saleId));
    res.header("Content-Type", "application/pdf");
    res.attachment(`buyer-invoice-${req.params.saleId}.pdf`);
    return res.send(pdf);
  },

  async paymentReminder(req: Request, res: Response) {
    const pdf = await documentService.paymentReminder(req.user?.dalalId, String(req.params.paymentId));
    res.header("Content-Type", "application/pdf");
    res.attachment(`payment-reminder-${req.params.paymentId}.pdf`);
    return res.send(pdf);
  },

  async ledgerStatement(req: Request, res: Response) {
    const farmerId = String(req.params.farmerId);
    const expires = Number(req.query.expires);
    const signature = String(req.query.sig ?? "");
    if (!verifyResourceLink(farmerId, expires, signature)) {
      throw new ApiError(401, "Invalid or expired ledger link", "LEDGER_LINK_INVALID");
    }
    // This route has no requireAuth gate (the WhatsApp user has no bearer token) — rate-limit by
    // farmerId so a leaked/guessed link within its expiry window can't be hammered.
    if (!checkRateLimit(`ledger-pdf:${farmerId}`, 5, 60 * 60_000)) {
      throw new ApiError(429, "Too many ledger requests, try again later", "LEDGER_RATE_LIMITED");
    }

    const pdf = await documentService.ledgerStatement(farmerId);
    res.header("Content-Type", "application/pdf");
    res.attachment(`ledger-${farmerId}.pdf`);
    return res.send(pdf);
  }
};
