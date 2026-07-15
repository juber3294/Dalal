import { commissionRuleService } from "../services/commission-rule.service.js";
import { created, ok } from "../utils/response.js";
export const commissionRuleController = {
    async list(req, res) {
        return ok(res, await commissionRuleService.list(req.user?.dalalId), "Commission rules fetched");
    },
    async create(req, res) {
        return created(res, await commissionRuleService.create(req.user?.dalalId, req.body), "Commission rule created");
    },
    async remove(req, res) {
        await commissionRuleService.remove(req.user?.dalalId, String(req.params.id));
        return ok(res, null, "Commission rule removed");
    },
    async resolve(req, res) {
        const farmerId = typeof req.query.farmerId === "string" ? req.query.farmerId : undefined;
        const productId = typeof req.query.productId === "string" ? req.query.productId : undefined;
        return ok(res, await commissionRuleService.resolve(req.user?.dalalId, farmerId, productId), "Commission rule resolved");
    }
};
