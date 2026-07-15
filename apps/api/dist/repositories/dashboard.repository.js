import { prisma } from "../config/prisma.js";
export const dashboardRepository = {
    async adminSummary() {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const [farmers, dalals, buyers, arrivals, sales, pendingPayments] = await Promise.all([
            prisma.farmerProfile.count({ where: { deletedAt: null } }),
            prisma.dalalProfile.count({ where: { deletedAt: null } }),
            prisma.buyerProfile.count({ where: { deletedAt: null } }),
            prisma.dailyArrival.aggregate({
                where: { arrivalTime: { gte: start, lt: end }, deletedAt: null },
                _sum: { quantity: true },
                _count: true
            }),
            prisma.sale.aggregate({
                where: { createdAt: { gte: start, lt: end }, deletedAt: null },
                _sum: { totalAmount: true },
                _count: true
            }),
            prisma.payment.aggregate({
                where: { status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }, deletedAt: null },
                _sum: { amount: true }
            })
        ]);
        return {
            totalFarmers: farmers,
            totalDalals: dalals,
            totalBuyers: buyers,
            todaysArrivalKg: Number(arrivals._sum.quantity ?? 0),
            todaysArrivalLots: arrivals._count,
            todaysSales: Number(sales._sum.totalAmount ?? 0),
            todaysSaleCount: sales._count,
            pendingPayments: Number(pendingPayments._sum.amount ?? 0)
        };
    },
    async dalalSummary(dalalId) {
        const start = new Date();
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 1);
        const [arrivals, sales, farmers, buyers, pendingPayments, commission] = await Promise.all([
            prisma.dailyArrival.aggregate({
                where: { dalalId, arrivalTime: { gte: start, lt: end }, deletedAt: null },
                _sum: { quantity: true },
                _count: true
            }),
            prisma.sale.aggregate({
                where: { dalalId, createdAt: { gte: start, lt: end }, deletedAt: null },
                _sum: { totalAmount: true },
                _count: true
            }),
            prisma.farmerProfile.count({ where: { dalalId, deletedAt: null } }),
            prisma.buyerProfile.count({ where: { dalalId, deletedAt: null } }),
            prisma.payment.aggregate({
                where: { status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }, sale: { dalalId } },
                _sum: { amount: true }
            }),
            prisma.sale.aggregate({
                where: { dalalId, createdAt: { gte: start, lt: end }, deletedAt: null },
                _sum: { commissionAmount: true }
            })
        ]);
        return {
            todaysArrivalKg: Number(arrivals._sum.quantity ?? 0),
            todaysArrivalLots: arrivals._count,
            todaysSales: Number(sales._sum.totalAmount ?? 0),
            todaysSaleCount: sales._count,
            activeFarmers: farmers,
            activeBuyers: buyers,
            pendingPayments: Number(pendingPayments._sum.amount ?? 0),
            commissionEarned: Number(commission._sum.commissionAmount ?? 0)
        };
    }
};
