import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const advanceService = {
    list(dalalId, farmerId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.farmerAdvance.findMany({
            where: { dalalId, farmerId, deletedAt: null },
            include: { farmer: { include: { user: true } } },
            orderBy: { createdAt: "desc" }
        });
    },
    async create(dalalId, data) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const farmer = await prisma.farmerProfile.findFirst({
            where: { id: data.farmerId, dalalId, deletedAt: null }
        });
        if (!farmer)
            throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");
        if (data.amount <= 0)
            throw new ApiError(422, "Amount must be positive", "INVALID_AMOUNT");
        return prisma.farmerAdvance.create({
            data: {
                dalalId,
                farmerId: data.farmerId,
                amount: data.amount,
                note: data.note
            }
        });
    },
    async markSettled(advanceId, dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const advance = await prisma.farmerAdvance.findFirst({
            where: { id: advanceId, dalalId, deletedAt: null }
        });
        if (!advance)
            throw new ApiError(404, "Advance not found", "ADVANCE_NOT_FOUND");
        return prisma.farmerAdvance.update({
            where: { id: advanceId },
            data: { settledAt: new Date() }
        });
    }
};
