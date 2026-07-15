import { Router } from "express";
import { Roles } from "../../types/domain.js";
import { paymentController } from "../../controllers/payment.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { recordPaymentSchema } from "../../validators/payment.validator.js";

export const paymentRoutes = Router();

paymentRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
paymentRoutes.get("/", asyncHandler(paymentController.list));
paymentRoutes.post("/", validateBody(recordPaymentSchema), asyncHandler(paymentController.record));
