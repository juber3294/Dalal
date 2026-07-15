import { Router } from "express";
import { buyerController } from "../../controllers/buyer.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createBuyerSchema } from "../../validators/buyer.validator.js";

export const buyerRoutes = Router();

buyerRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
buyerRoutes.get("/", asyncHandler(buyerController.list));
buyerRoutes.post("/", validateBody(createBuyerSchema), asyncHandler(buyerController.create));
