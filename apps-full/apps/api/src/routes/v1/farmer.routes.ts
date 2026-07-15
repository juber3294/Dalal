import { Router } from "express";
import { farmerController } from "../../controllers/farmer.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createFarmerSchema } from "../../validators/farmer.validator.js";

export const farmerRoutes = Router();

farmerRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN));
farmerRoutes.get("/", asyncHandler(farmerController.list));
farmerRoutes.post("/", validateBody(createFarmerSchema), asyncHandler(farmerController.create));
farmerRoutes.get("/:id", asyncHandler(farmerController.profile));
import { Roles } from "../../types/domain.js";
