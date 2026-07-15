import { saleService } from "../services/sale.service.js";
import { created, ok } from "../utils/response.js";
export const saleController = {
    async list(req, res) {
        return ok(res, await saleService.list(req.user?.dalalId), "Sales fetched");
    },
    async create(req, res) {
        return created(res, await saleService.create(req.user?.dalalId, req.body, req.user?.id), "Sale created");
    }
};
