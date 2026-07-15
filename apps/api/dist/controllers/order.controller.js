import { orderService } from "../services/order.service.js";
import { ApiError } from "../utils/api-error.js";
import { created, ok } from "../utils/response.js";
function actor(req) {
    if (!req.user)
        throw new ApiError(401, "Authentication required", "AUTH_REQUIRED");
    return { role: req.user.role, dalalId: req.user.dalalId, buyerId: req.user.buyerId };
}
export const orderController = {
    async list(req, res) {
        return ok(res, await orderService.list(actor(req)), "Orders fetched");
    },
    async create(req, res) {
        return created(res, await orderService.create(actor(req), req.body), "Order created");
    },
    async updateStatus(req, res) {
        return ok(res, await orderService.updateStatus(String(req.params.id), actor(req), req.body.status), "Order status updated");
    }
};
