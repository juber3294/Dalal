import { paymentService } from "../services/payment.service.js";
import { created, ok } from "../utils/response.js";
export const paymentController = {
    async list(req, res) {
        return ok(res, await paymentService.list(req.user?.dalalId), "Payments fetched");
    },
    async record(req, res) {
        const idempotencyKey = req.header("Idempotency-Key") || undefined;
        return created(res, await paymentService.record(req.user?.dalalId, req.body, req.user?.id, idempotencyKey), "Payment recorded");
    }
};
