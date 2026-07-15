import { Router } from "express";
import { whatsappAdminController } from "../../controllers/whatsapp-admin.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { upsertWhatsAppAccountSchema, upsertWhatsAppTemplateSchema } from "../../validators/whatsapp-admin.validator.js";

export const whatsappAdminRoutes = Router();

whatsappAdminRoutes.use(requireAuth);
whatsappAdminRoutes.get("/accounts", allowRoles(Roles.DALAL, Roles.STAFF), asyncHandler(whatsappAdminController.listAccounts));
whatsappAdminRoutes.post("/accounts", allowRoles(Roles.DALAL, Roles.STAFF), validateBody(upsertWhatsAppAccountSchema), asyncHandler(whatsappAdminController.upsertAccount));
whatsappAdminRoutes.get("/templates", allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN), asyncHandler(whatsappAdminController.listTemplates));
whatsappAdminRoutes.post("/templates", allowRoles(Roles.APMC_ADMIN, Roles.SUPER_ADMIN), validateBody(upsertWhatsAppTemplateSchema), asyncHandler(whatsappAdminController.upsertTemplate));
