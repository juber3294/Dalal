import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const commissionRuleService = {
    list(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.commissionRule.findMany({
            where: { dalalId, deletedAt: null },
            include: { farmer: { include: { user: true } }, product: true },
            orderBy: { createdAt: "desc" }
        });
    },
    create(dalalId, input) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.commissionRule.create({
            data: {
                dalalId,
                farmerId: input.farmerId,
                productId: input.productId,
                commissionType: input.commissionType,
                percentage: input.commissionType === "PERCENTAGE" ? input.percentage : undefined,
                fixedAmount: input.commissionType === "FIXED" ? input.fixedAmount : undefined
            },
            include: { farmer: { include: { user: true } }, product: true }
        });
    },
    async remove(dalalId, id) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const rule = await prisma.commissionRule.findFirst({ where: { id, dalalId, deletedAt: null } });
        if (!rule)
            throw new ApiError(404, "Commission rule not found", "COMMISSION_RULE_NOT_FOUND");
        await prisma.commissionRule.update({ where: { id }, data: { deletedAt: new Date() } });
    },
    /**
     * Picks the most specific applicable rule: farmer+product beats farmer-only beats
     * product-only. Returns null if nothing matches, so the caller falls back to the dalal's
     * default commissionPercentage or manual entry.
     */
    async resolve(dalalId, farmerId, productId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const rules = await prisma.commissionRule.findMany({
            where: {
                dalalId,
                deletedAt: null,
                OR: [
                    farmerId && productId ? { farmerId, productId } : undefined,
                    farmerId ? { farmerId, productId: null } : undefined,
                    productId ? { productId, farmerId: null } : undefined
                ].filter((clause) => Boolean(clause))
            }
        });
        const farmerAndProduct = rules.find((rule) => rule.farmerId === farmerId && rule.productId === productId);
        const farmerOnly = rules.find((rule) => rule.farmerId === farmerId && rule.productId === null);
        const productOnly = rules.find((rule) => rule.productId === productId && rule.farmerId === null);
        return farmerAndProduct ?? farmerOnly ?? productOnly ?? null;
    }
};
