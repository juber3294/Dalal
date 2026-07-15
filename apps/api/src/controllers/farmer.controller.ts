import type { Request, Response } from "express";
import { farmerService } from "../services/farmer.service.js";
import { created, ok } from "../utils/response.js";

export const farmerController = {
  async list(req: Request, res: Response) {
    return ok(res, await farmerService.list(req.user?.dalalId, {
      search: String(req.query.search ?? ""),
      village: String(req.query.village ?? "")
    }), "Farmers fetched");
  },

  async create(req: Request, res: Response) {
    return created(res, await farmerService.create(req.user?.dalalId, req.body), "Farmer created");
  },

  async profile(req: Request, res: Response) {
    return ok(res, await farmerService.profile(String(req.params.id), req.user?.dalalId), "Farmer profile fetched");
  }
};
