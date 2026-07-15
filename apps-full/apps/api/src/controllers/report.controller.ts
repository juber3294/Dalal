import type { Request, Response } from "express";
import { reportService } from "../services/report.service.js";
import { ok } from "../utils/response.js";

export const reportController = {
  async dailySales(req: Request, res: Response) {
    return ok(res, await reportService.dailySales(req.user?.dalalId, req.query as Record<string, string>), "Daily sales report fetched");
  },

  async dailySalesCsv(req: Request, res: Response) {
    const rows = await reportService.dailySales(req.user?.dalalId, req.query as Record<string, string>);
    res.header("Content-Type", "text/csv");
    res.attachment("daily-sales-report.csv");
    return res.send(reportService.toCsv(rows));
  }
};
