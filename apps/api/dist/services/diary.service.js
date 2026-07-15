import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const diaryService = {
    async today(dalalId, filters) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const day = filters?.date ? new Date(filters.date) : new Date();
        day.setHours(0, 0, 0, 0);
        const next = new Date(day);
        next.setDate(next.getDate() + 1);
        const search = filters?.search?.trim();
        return prisma.dailyArrival.findMany({
            where: {
                dalalId,
                deletedAt: null,
                arrivalTime: { gte: day, lt: next },
                OR: search
                    ? [
                        { farmer: { user: { name: { contains: search } } } },
                        { farmer: { village: { contains: search } } },
                        { product: { name: { contains: search } } }
                    ]
                    : undefined
            },
            include: { farmer: { include: { user: { select: safeUserSelect } } }, product: true, sales: true },
            orderBy: { arrivalTime: "desc" }
        });
    },
    async hisab(dalalId, farmerName) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const farmer = await prisma.farmerProfile.findFirst({
            where: { dalalId, deletedAt: null, user: { name: { contains: farmerName } } },
            include: { user: { select: safeUserSelect } }
        });
        if (!farmer)
            throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");
        const [sales, paid] = await Promise.all([
            prisma.sale.aggregate({ where: { farmerId: farmer.id, deletedAt: null }, _sum: { farmerPayableAmount: true } }),
            prisma.payment.aggregate({ where: { farmerId: farmer.id, status: "PAID", deletedAt: null }, _sum: { amount: true } })
        ]);
        return {
            farmer,
            totalSales: Number(sales._sum.farmerPayableAmount ?? 0),
            paid: Number(paid._sum.amount ?? 0),
            remaining: Number(farmer.pendingAmount)
        };
    }
};
