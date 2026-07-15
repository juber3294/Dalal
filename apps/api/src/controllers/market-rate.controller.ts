import type { Request, Response } from "express";
import { marketRateService } from "../services/market-rate.service.js";
import { created, ok } from "../utils/response.js";

export const marketRateController = {
  async list(_req: Request, res: Response) {
    return ok(res, await marketRateService.list(), "Market rates fetched");
  },

  async upsert(req: Request, res: Response) {
    return created(res, await marketRateService.upsert(req.body), "Market rate saved");
  }
};
