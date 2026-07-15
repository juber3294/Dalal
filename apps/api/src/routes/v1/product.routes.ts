import { Router } from "express";
import { productController } from "../../controllers/product.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const productRoutes = Router();

productRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF, Roles.BUYER, Roles.FARMER, Roles.APMC_ADMIN, Roles.SUPER_ADMIN));
productRoutes.get("/", asyncHandler(productController.list));
