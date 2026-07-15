import type { Request, Response } from "express";
import { arrivalService } from "../services/arrival.service.js";
import { created, ok } from "../utils/response.js";

export const arrivalController = {
  async list(req: Request, res: Response) {
    return ok(res, await arrivalService.list(req.user?.dalalId), "Arrivals fetched");
  },

  async create(req: Request, res: Response) {
    return created(res, await arrivalService.create(req.user?.dalalId, req.body, req.user?.id), "Arrival created");
  },

  async updateStatus(req: Request, res: Response) {
    return ok(res, await arrivalService.updateStatus(req.user?.dalalId, String(req.params.id), req.body.status, req.user?.id), "Arrival status updated");
  }
};
