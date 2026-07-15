import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { settlementService } from "./settlement.service.js";

export const advanceService = {
    list(dalalId?: string, farmerId?: string) {
        if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.farmerAdvance.findMany({
            where: { dalalId, farmerId, deletedAt: null },
            include: { farmer: { include: { user: true } } },
            orderBy: { createdAt: "desc" }
        });
    },

    async create(
        dalalId: string | undefined,
        data: { farmerId: string; amount: number; note?: string; interestRatePa?: number; interestType?: "FLAT" | "COMPOUND_DAILY" | "COMPOUND_MONTHLY"; clientMutationId?: string }
    ) {
        if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");

        // Offline-sync replay guard: a mutation retried after a dropped response (not an actual
        // duplicate submission) must resolve to the same row instead of creating a second advance.
        if (data.clientMutationId) {
            const existing = await prisma.farmerAdvance.findUnique({ where: { clientMutationId: data.clientMutationId } });
            if (existing) return existing;
        }

        const farmer = await prisma.farmerProfile.findFirst({
            where: { id: data.farmerId, dalalId, deletedAt: null }
        });
        if (!farmer) throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");

        if (data.amount <= 0) throw new ApiError(422, "Amount must be positive", "INVALID_AMOUNT");

        return prisma.farmerAdvance.create({
            data: {
                dalalId,
                farmerId: data.farmerId,
                amount: data.amount,
                note: data.note,
                interestRatePa: data.interestRatePa ?? 0,
                interestType: data.interestType ?? "FLAT",
                clientMutationId: data.clientMutationId
            }
        });
    },

    async markSettled(advanceId: string, dalalId: string | undefined) {
        if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");

        const advance = await prisma.farmerAdvance.findFirst({
            where: { id: advanceId, dalalId, deletedAt: null }
        });
        if (!advance) throw new ApiError(404, "Advance not found", "ADVANCE_NOT_FOUND");

        return prisma.farmerAdvance.update({
            where: { id: advanceId },
            data: { settledAt: new Date() }
        });
    },

    /**
     * Settles outstanding advances against a cash/off-sale amount (interest before principal,
     * oldest advance first) without requiring a new Sale — for when a farmer pays back an
     * advance directly rather than it being deducted from a sale payout.
     */
    async settle(dalalId: string | undefined, farmerId: string, availableAmount: number, settlementDate?: Date) {
        if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        if (availableAmount <= 0) throw new ApiError(422, "Settlement amount must be positive", "INVALID_AMOUNT");

        const farmer = await prisma.farmerProfile.findFirst({ where: { id: farmerId, dalalId, deletedAt: null } });
        if (!farmer) throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");

        const date = settlementDate ?? new Date();

        return prisma.$transaction(async (tx) => {
            const outstanding = await tx.farmerAdvance.findMany({
                where: { dalalId, farmerId, settledAt: null, deletedAt: null },
                orderBy: { createdAt: "asc" }
            });
            if (outstanding.length === 0) {
                throw new ApiError(409, "No outstanding advances for this farmer", "NO_OUTSTANDING_ADVANCES");
            }
            if (date < outstanding[0].createdAt) {
                throw new ApiError(422, "Settlement date cannot be before the earliest advance's issue date", "INVALID_SETTLEMENT_DATE");
            }

            return settlementService.executeSettlement(tx, dalalId, farmerId, availableAmount, date);
        });
    }
};
