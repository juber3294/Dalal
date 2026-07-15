import { diaryService } from "../services/diary.service.js";
import { ok } from "../utils/response.js";
export const diaryController = {
    async today(req, res) {
        return ok(res, await diaryService.today(req.user?.dalalId, req.query), "Digital diary fetched");
    },
    async hisab(req, res) {
        return ok(res, await diaryService.hisab(req.user?.dalalId, String(req.query.farmer ?? "")), "Farmer hisab fetched");
    }
};
