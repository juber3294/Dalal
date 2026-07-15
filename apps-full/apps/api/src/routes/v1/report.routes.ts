import { Router } from "express";
import { reportController } from "../../controllers/report.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { Roles } from "../../types/domain.js";

export const reportRoutes = Router();

reportRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN));
reportRoutes.get("/daily-sales", asyncHandler(reportController.dailySales));
reportRoutes.get("/daily-sales.csv", asyncHandler(reportController.dailySalesCsv));
