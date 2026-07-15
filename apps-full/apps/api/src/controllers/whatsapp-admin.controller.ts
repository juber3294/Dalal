import type { Request, Response } from "express";
import { whatsappAdminService } from "../services/whatsapp-admin.service.js";
import { created, ok } from "../utils/response.js";

export const whatsappAdminController = {
  async listAccounts(req: Request, res: Response) {
    return ok(res, await whatsappAdminService.listAccounts(req.user?.dalalId), "WhatsApp accounts fetched");
  },

  async upsertAccount(req: Request, res: Response) {
    return created(res, await whatsappAdminService.upsertAccount(req.user?.dalalId, req.body), "WhatsApp account saved");
  },

  async listTemplates(_req: Request, res: Response) {
    return ok(res, await whatsappAdminService.listTemplates(), "WhatsApp templates fetched");
  },

  async upsertTemplate(req: Request, res: Response) {
    return created(res, await whatsappAdminService.upsertTemplate(req.body), "WhatsApp template saved");
  }
};
