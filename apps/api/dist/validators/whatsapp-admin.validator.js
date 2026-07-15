import { z } from "zod";
export const upsertWhatsAppAccountSchema = z.object({
    phoneNumberId: z.string().min(1),
    businessAccountId: z.string().min(1),
    accessToken: z.string().min(1),
    status: z.enum(["ACTIVE", "INACTIVE", "DISCONNECTED"]).default("ACTIVE")
});
export const upsertWhatsAppTemplateSchema = z.object({
    name: z.string().min(1),
    category: z.enum(["MARKETING", "UTILITY", "AUTHENTICATION", "SERVICE"]),
    language: z.string().default("gu"),
    body: z.string().min(1),
    status: z.enum(["DRAFT", "APPROVED", "REJECTED", "PAUSED"]).default("DRAFT")
});
