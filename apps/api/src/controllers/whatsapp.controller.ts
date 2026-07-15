import type { Request, Response } from "express";
import { env } from "../config/env.js";
import { parseInboundWebhookPayload, whatsappService } from "../services/whatsapp.service.js";
import { whatsappMessageSchema } from "../validators/whatsapp.validator.js";
import { created, ok } from "../utils/response.js";

export const whatsappController = {
  verify(req: Request, res: Response) {
    if (req.query["hub.verify_token"] === env.WHATSAPP_VERIFY_TOKEN) {
      return res.send(req.query["hub.challenge"]);
    }
    return res.sendStatus(403);
  },

  async receive(req: Request, res: Response) {
    const normalized = parseInboundWebhookPayload(req.body);
    // Status callbacks / non-text message types carry nothing to process; ack without erroring.
    if (!normalized) return res.sendStatus(200);

    const message = whatsappMessageSchema.parse(normalized);
    const result = await whatsappService.handleInbound(message);
    return created(res, result, "WhatsApp message stored");
  },

  async list(req: Request, res: Response) {
    return ok(res, await whatsappService.listMessages(req.user?.dalalId), "WhatsApp messages fetched");
  },

  async sendTemplate(req: Request, res: Response) {
    return created(res, await whatsappService.sendTemplate({ ...req.body, dalalId: req.user!.dalalId }), "WhatsApp template queued");
  },

  async sendSaleInvoice(req: Request, res: Response) {
    return created(res, await whatsappService.sendSaleInvoice({ ...req.body, dalalId: req.user!.dalalId }), "Sale invoice sent on WhatsApp");
  },

  async sendPaymentReminder(req: Request, res: Response) {
    return created(res, await whatsappService.sendPaymentReminder({ ...req.body, dalalId: req.user!.dalalId }), "Payment reminder sent");
  },

  async listConversations(req: Request, res: Response) {
    return ok(res, await whatsappService.listConversations(req.user?.dalalId), "Conversations fetched");
  },

  async listThread(req: Request, res: Response) {
    return ok(res, await whatsappService.listThread(req.user?.dalalId, String(req.params.mobile)), "Thread fetched");
  },

  async sendMessage(req: Request, res: Response) {
    return created(res, await whatsappService.sendMessage({ ...req.body, dalalId: req.user!.dalalId }), "Message sent");
  }
};
