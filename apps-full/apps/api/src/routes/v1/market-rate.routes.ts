import { Router } from "express";
import { marketRateController } from "../../controllers/market-rate.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { upsertMarketRateSchema } from "../../validators/market-rate.validator.js";

export const marketRateRoutes = Router();

marketRateRoutes.get("/", asyncHandler(marketRateController.list));
marketRateRoutes.post(
  "/",
  requireAuth,
  allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN),
  validateBody(upsertMarketRateSchema),
  asyncHandler(marketRateController.upsert)
);
import { Roles } from "../../types/domain.js";
