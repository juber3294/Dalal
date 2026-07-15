import { Router } from "express";
import { intelligenceController } from "../../controllers/intelligence.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const intelligenceRoutes = Router();

intelligenceRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN));
intelligenceRoutes.get("/", asyncHandler(intelligenceController.list));
intelligenceRoutes.post("/generate", asyncHandler(intelligenceController.generate));
