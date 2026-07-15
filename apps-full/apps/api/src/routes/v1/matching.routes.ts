import { Router } from "express";
import { matchingController } from "../../controllers/matching.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";

export const matchingRoutes = Router();

matchingRoutes.use(requireAuth);
matchingRoutes.get("/", allowRoles(Roles.DALAL, Roles.STAFF), asyncHandler(matchingController.list));
matchingRoutes.post("/orders/:orderId/generate", allowRoles(Roles.BUYER, Roles.DALAL, Roles.STAFF), asyncHandler(matchingController.generate));
