import { Router } from "express";
import { orderController } from "../../controllers/order.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createOrderSchema, updateOrderStatusSchema } from "../../validators/order.validator.js";

export const orderRoutes = Router();

orderRoutes.use(requireAuth, allowRoles(Roles.BUYER, Roles.DALAL, Roles.STAFF));
orderRoutes.get("/", asyncHandler(orderController.list));
orderRoutes.post("/", validateBody(createOrderSchema), asyncHandler(orderController.create));
orderRoutes.patch("/:id/status", validateBody(updateOrderStatusSchema), asyncHandler(orderController.updateStatus));
import { Roles } from "../../types/domain.js";
