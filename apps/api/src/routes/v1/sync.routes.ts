import { Router } from "express";
import { syncController } from "../../controllers/sync.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { Roles } from "../../types/domain.js";
import { syncBatchSchema } from "../../validators/sync.validator.js";

export const syncRoutes = Router();

syncRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
syncRoutes.post("/batch", validateBody(syncBatchSchema), asyncHandler(syncController.batch));
