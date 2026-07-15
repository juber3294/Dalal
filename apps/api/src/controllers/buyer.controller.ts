import type { Request, Response } from "express";
import { buyerService } from "../services/buyer.service.js";
import { created, ok } from "../utils/response.js";

export const buyerController = {
  async list(req: Request, res: Response) {
    return ok(res, await buyerService.list(req.user?.dalalId), "Buyers fetched");
  },

  async create(req: Request, res: Response) {
    return created(res, await buyerService.create(req.user?.dalalId, req.body), "Buyer created");
  }
};
