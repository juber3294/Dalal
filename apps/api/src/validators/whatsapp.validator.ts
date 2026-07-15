import { z } from "zod";

export const whatsappMessageSchema = z.object({
  mobile: z.string().min(10).max(15),
  body: z.string().min(1),
  waMessageId: z.string().optional(),
  buttonId: z.string().optional()
});

export const sendWhatsAppTemplateSchema = z.object({
  receiver: z.string().min(10).max(15),
  templateName: z.string().min(1),
  language: z.string().default("gu"),
  variables: z.record(z.union([z.string(), z.number()])).default({})
});

export const sendSaleInvoiceSchema = z.object({
  saleId: z.string().min(1),
  recipient: z.enum(["farmer", "buyer", "both"]).default("both"),
  language: z.enum(["en", "gu"]).default("gu"),
  farmerMessage: z.string().min(1).optional(),
  buyerMessage: z.string().min(1).optional()
});

export const sendPaymentReminderSchema = z.object({
  paymentId: z.string().min(1),
  language: z.enum(["en", "gu"]).default("gu")
});

export const sendMessageSchema = z.object({
  receiver: z.string().min(10).max(15),
  message: z.string().min(1)
});
