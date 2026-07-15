import type { Request, Response } from "express";
import { dashboardService } from "../services/dashboard.service.js";
import { ok } from "../utils/response.js";

export const dashboardController = {
  async summary(req: Request, res: Response) {
    return ok(res, await dashboardService.summary(req.user?.dalalId, req.user?.role), "Dashboard summary fetched");
  }
};
