import { Router } from "express";
import { Roles } from "../../types/domain.js";
import { crateController } from "../../controllers/crate.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { recordCrateTransactionSchema } from "../../validators/crate.validator.js";

export const crateRoutes = Router();

crateRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
crateRoutes.get("/", asyncHandler(crateController.list));
crateRoutes.get("/balances", asyncHandler(crateController.balances));
crateRoutes.post("/", validateBody(recordCrateTransactionSchema), asyncHandler(crateController.record));
