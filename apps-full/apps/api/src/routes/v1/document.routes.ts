import { Router } from "express";
import { documentController } from "../../controllers/document.controller.js";
import { allowRoles, requireAuth } from "../../middlewares/auth.middleware.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { Roles } from "../../types/domain.js";

export const documentRoutes = Router();

documentRoutes.use(requireAuth, allowRoles(Roles.DALAL, Roles.STAFF));
documentRoutes.get("/sales/:saleId/farmer-receipt.pdf", asyncHandler(documentController.farmerReceipt));
documentRoutes.get("/sales/:saleId/buyer-invoice.pdf", asyncHandler(documentController.buyerInvoice));
documentRoutes.get("/payments/:paymentId/payment-reminder.pdf", asyncHandler(documentController.paymentReminder));
