import { Router } from "express";
import { commissionRuleController } from "../../controllers/commission-rule.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { createCommissionRuleSchema } from "../../validators/commission-rule.validator.js";

export const commissionRuleRoutes = Router();

commissionRuleRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
commissionRuleRoutes.get("/resolve", asyncHandler(commissionRuleController.resolve));
commissionRuleRoutes.get("/", asyncHandler(commissionRuleController.list));
commissionRuleRoutes.post("/", validateBody(createCommissionRuleSchema), asyncHandler(commissionRuleController.create));
commissionRuleRoutes.delete("/:id", asyncHandler(commissionRuleController.remove));
