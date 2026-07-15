import { buyerService } from "../services/buyer.service.js";
import { created, ok } from "../utils/response.js";
export const buyerController = {
    async list(req, res) {
        return ok(res, await buyerService.list(req.user?.dalalId), "Buyers fetched");
    },
    async create(req, res) {
        return created(res, await buyerService.create(req.user?.dalalId, req.body), "Buyer created");
    }
};
