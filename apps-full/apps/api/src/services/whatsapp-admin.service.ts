import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { encryptSecret } from "../utils/crypto.js";

export const whatsappAdminService = {
  listAccounts(dalalId?: string) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.whatsAppAccount.findMany({
      where: { dalalId, deletedAt: null },
      select: { id: true, dalalId: true, phoneNumberId: true, businessAccountId: true, status: true, createdAt: true, updatedAt: true }
    });
  },

  upsertAccount(dalalId: string | undefined, data: { phoneNumberId: string; businessAccountId: string; accessToken: string; status: "ACTIVE" | "INACTIVE" | "DISCONNECTED" }) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.whatsAppAccount.upsert({
      where: { dalalId_phoneNumberId: { dalalId, phoneNumberId: data.phoneNumberId } },
      update: { businessAccountId: data.businessAccountId, accessToken: encryptSecret(data.accessToken), status: data.status },
      create: { dalalId, phoneNumberId: data.phoneNumberId, businessAccountId: data.businessAccountId, accessToken: encryptSecret(data.accessToken), status: data.status },
      select: { id: true, dalalId: true, phoneNumberId: true, businessAccountId: true, status: true, createdAt: true, updatedAt: true }
    });
  },

  listTemplates() {
    return prisma.whatsAppTemplate.findMany({ where: { deletedAt: null }, orderBy: { updatedAt: "desc" } });
  },

  upsertTemplate(data: { name: string; category: "MARKETING" | "UTILITY" | "AUTHENTICATION" | "SERVICE"; language: string; body: string; status: "DRAFT" | "APPROVED" | "REJECTED" | "PAUSED" }) {
    return prisma.whatsAppTemplate.upsert({
      where: { name_language: { name: data.name, language: data.language } },
      update: data,
      create: data
    });
  }
};
