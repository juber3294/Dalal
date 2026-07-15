import { Router } from "express";
import { saleController } from "../../controllers/sale.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createSaleSchema } from "../../validators/sale.validator.js";

export const saleRoutes = Router();

saleRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
saleRoutes.get("/", asyncHandler(saleController.list));
saleRoutes.post("/", validateBody(createSaleSchema), asyncHandler(saleController.create));
import { Roles } from "../../types/domain.js";
