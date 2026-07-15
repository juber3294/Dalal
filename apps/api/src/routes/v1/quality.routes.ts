import { Router } from "express";
import { qualityController } from "../../controllers/quality.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createQualityAnalysisSchema } from "../../validators/quality.validator.js";

export const qualityRoutes = Router();

qualityRoutes.use(requireAuth);
qualityRoutes.get("/", allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN), asyncHandler(qualityController.list));
qualityRoutes.post("/", allowRoles(Roles.DALAL, Roles.STAFF, Roles.FARMER), validateBody(createQualityAnalysisSchema), asyncHandler(qualityController.create));
