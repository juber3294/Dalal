import { Router } from "express";
import { dashboardController } from "../../controllers/dashboard.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const dashboardRoutes = Router();

dashboardRoutes.get(
  "/summary",
  requireAuth,
  allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN),
  asyncHandler(dashboardController.summary)
);
import { Roles } from "../../types/domain.js";
