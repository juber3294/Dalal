import type { Request, Response } from "express";
import { syncService, type SyncMutation } from "../services/sync.service.js";
import { ok } from "../utils/response.js";

export const syncController = {
  async batch(req: Request, res: Response) {
    const mutations = req.body.mutations as SyncMutation[];
    const results = await syncService.processBatch(req.user?.dalalId, req.user?.id, mutations);
    return ok(res, results, "Batch processed");
  }
};
