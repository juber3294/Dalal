import { Router } from "express";
import { adminExperienceController, buyerExperienceController, farmerExperienceController } from "../../controllers/role-experience.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const farmerExperienceRoutes = Router();
farmerExperienceRoutes.use(requireAuth, allowRoles(Roles.FARMER));
farmerExperienceRoutes.get("/dashboard", asyncHandler(farmerExperienceController.dashboard));
farmerExperienceRoutes.get("/arrivals", asyncHandler(farmerExperienceController.arrivals));
farmerExperienceRoutes.get("/sales", asyncHandler(farmerExperienceController.sales));
farmerExperienceRoutes.get("/payments", asyncHandler(farmerExperienceController.payments));
farmerExperienceRoutes.get("/market-rates", asyncHandler(farmerExperienceController.marketRates));

export const buyerExperienceRoutes = Router();
buyerExperienceRoutes.use(requireAuth, allowRoles(Roles.BUYER));
buyerExperienceRoutes.get("/dashboard", asyncHandler(buyerExperienceController.dashboard));
buyerExperienceRoutes.get("/orders", asyncHandler(buyerExperienceController.orders));
buyerExperienceRoutes.get("/purchases", asyncHandler(buyerExperienceController.purchases));
buyerExperienceRoutes.get("/payments", asyncHandler(buyerExperienceController.payments));

export const adminExperienceRoutes = Router();
adminExperienceRoutes.use(requireAuth, allowRoles(Roles.APMC_ADMIN, Roles.SUPER_ADMIN));
adminExperienceRoutes.get("/dashboard", asyncHandler(adminExperienceController.dashboard));
adminExperienceRoutes.get("/users", asyncHandler(adminExperienceController.users));
adminExperienceRoutes.get("/reports", asyncHandler(adminExperienceController.reports));
