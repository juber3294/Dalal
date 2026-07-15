import { Router } from "express";
import { whatsappController } from "../../controllers/whatsapp.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { validateBody } from "../../middlewares/validate.middleware.js";
import { verifyWhatsAppSignature } from "../../middlewares/whatsapp-signature.middleware.js";
import { Roles } from "../../types/domain.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendMessageSchema, sendPaymentReminderSchema, sendSaleInvoiceSchema, sendWhatsAppTemplateSchema } from "../../validators/whatsapp.validator.js";

export const whatsappRoutes = Router();

whatsappRoutes.get("/webhook", whatsappController.verify);
// Body shape is Meta's raw webhook payload, normalized inside the controller — validated there
// after normalization, so no validateBody schema gate here. Signature check runs first.
whatsappRoutes.post("/webhook", verifyWhatsAppSignature, asyncHandler(whatsappController.receive));
whatsappRoutes.get("/messages", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF, Roles.APMC_ADMIN), asyncHandler(whatsappController.list));
whatsappRoutes.post("/send-template", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), validateBody(sendWhatsAppTemplateSchema), asyncHandler(whatsappController.sendTemplate));
whatsappRoutes.post("/send-sale-invoice", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), validateBody(sendSaleInvoiceSchema), asyncHandler(whatsappController.sendSaleInvoice));
whatsappRoutes.post("/send-payment-reminder", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), validateBody(sendPaymentReminderSchema), asyncHandler(whatsappController.sendPaymentReminder));
whatsappRoutes.get("/conversations", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), asyncHandler(whatsappController.listConversations));
whatsappRoutes.get("/messages/:mobile", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), asyncHandler(whatsappController.listThread));
whatsappRoutes.post("/send-message", requireAuth, allowRoles(Roles.DALAL, Roles.STAFF), validateBody(sendMessageSchema), asyncHandler(whatsappController.sendMessage));
