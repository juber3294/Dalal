import type { Request, Response } from "express";
import { crateService } from "../services/crate.service.js";
import { created, ok } from "../utils/response.js";

export const crateController = {
  async list(req: Request, res: Response) {
    return ok(res, await crateService.list(req.user?.dalalId), "Crate transactions fetched");
  },

  async record(req: Request, res: Response) {
    return created(res, await crateService.record(req.user?.dalalId, req.body, req.user?.id), "Crate transaction recorded");
  },

  async balances(req: Request, res: Response) {
    return ok(res, await crateService.balances(req.user?.dalalId), "Crate balances fetched");
  }
};
