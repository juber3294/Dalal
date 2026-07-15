import type { Request, Response } from "express";
import { diaryService } from "../services/diary.service.js";
import { ok } from "../utils/response.js";

export const diaryController = {
  async today(req: Request, res: Response) {
    return ok(res, await diaryService.today(req.user?.dalalId, req.query as Record<string, string>), "Digital diary fetched");
  },

  async hisab(req: Request, res: Response) {
    return ok(res, await diaryService.hisab(req.user?.dalalId, String(req.query.farmer ?? "")), "Farmer hisab fetched");
  }
};
