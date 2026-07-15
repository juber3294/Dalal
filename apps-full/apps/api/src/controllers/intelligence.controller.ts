import type { Request, Response } from "express";
import { intelligenceService } from "../services/intelligence.service.js";
import { created, ok } from "../utils/response.js";

export const intelligenceController = {
  async list(req: Request, res: Response) {
    return ok(res, await intelligenceService.list(req.user?.dalalId), "Market intelligence fetched");
  },

  async generate(req: Request, res: Response) {
    return created(res, await intelligenceService.generateDaily(new Date(), req.user?.dalalId), "Market intelligence generated");
  }
};
