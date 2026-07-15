import { Router } from "express";
import { arrivalController } from "../../controllers/arrival.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createArrivalSchema, updateArrivalStatusSchema } from "../../validators/arrival.validator.js";

export const arrivalRoutes = Router();

arrivalRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
arrivalRoutes.get("/", asyncHandler(arrivalController.list));
arrivalRoutes.post("/", validateBody(createArrivalSchema), asyncHandler(arrivalController.create));
arrivalRoutes.patch("/:id/status", validateBody(updateArrivalStatusSchema), asyncHandler(arrivalController.updateStatus));
import { Roles } from "../../types/domain.js";
