import { intelligenceService } from "../services/intelligence.service.js";
import { created, ok } from "../utils/response.js";
export const intelligenceController = {
    async list(req, res) {
        return ok(res, await intelligenceService.list(req.user?.dalalId), "Market intelligence fetched");
    },
    async generate(req, res) {
        return created(res, await intelligenceService.generateDaily(new Date(), req.user?.dalalId), "Market intelligence generated");
    }
};
