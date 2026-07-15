import type { Request, Response } from "express";
import { voiceCommandService } from "../services/voice-command.service.js";
import { created, ok } from "../utils/response.js";

export const voiceCommandController = {
  async parse(req: Request, res: Response) {
    return created(res, await voiceCommandService.parse(req.user?.id, req.user?.dalalId, req.body), "Voice command parsed");
  },

  async confirmArrival(req: Request, res: Response) {
    return created(res, await voiceCommandService.confirmArrival(String(req.params.id), req.user?.dalalId, req.user?.id, req.body), "Arrival saved from voice");
  },

  async farmerSuggestions(req: Request, res: Response) {
    return ok(res, await voiceCommandService.farmerSuggestions(req.user?.dalalId, String(req.query.name ?? ""), String(req.query.village ?? "")), "Farmer suggestions fetched");
  },

  async history(req: Request, res: Response) {
    return ok(res, await voiceCommandService.history(req.user?.id), "Voice command history fetched");
  }
};
