import { qualityService } from "../services/quality.service.js";
import { created, ok } from "../utils/response.js";
export const qualityController = {
    async list(_req, res) {
        return ok(res, await qualityService.list(), "Quality analyses fetched");
    },
    async create(req, res) {
        return created(res, await qualityService.create(req.body), "Quality analysis stored");
    }
};
