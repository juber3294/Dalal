import type { Request, Response } from "express";
import { matchingService } from "../services/matching.service.js";
import { ApiError } from "../utils/api-error.js";
import { created, ok } from "../utils/response.js";

export const matchingController = {
  async generate(req: Request, res: Response) {
    if (!req.user) throw new ApiError(401, "Authentication required", "AUTH_REQUIRED");
    const actor = { role: req.user.role, dalalId: req.user.dalalId, buyerId: req.user.buyerId };
    return created(res, await matchingService.generateForOrder(String(req.params.orderId), actor), "Matches generated");
  },

  async list(req: Request, res: Response) {
    return ok(res, await matchingService.listForDalal(req.user?.dalalId), "Matches fetched");
  }
};
