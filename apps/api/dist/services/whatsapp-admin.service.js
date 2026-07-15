import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { encryptSecret } from "../utils/crypto.js";
export const whatsappAdminService = {
    listAccounts(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.whatsAppAccount.findMany({
            where: { dalalId, deletedAt: null },
            select: { id: true, dalalId: true, phoneNumberId: true, businessAccountId: true, status: true, createdAt: true, updatedAt: true }
        });
    },
    upsertAccount(dalalId, data) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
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
    upsertTemplate(data) {
        return prisma.whatsAppTemplate.upsert({
            where: { name_language: { name: data.name, language: data.language } },
            update: data,
            create: data
        });
    }
};
