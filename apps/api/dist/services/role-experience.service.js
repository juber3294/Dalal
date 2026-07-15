import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { safeUserSelect } from "../utils/safe-select.js";
function todayRange() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);
    return { start, end };
}
function requireFarmer(farmerId) {
    if (!farmerId)
        throw new ApiError(400, "Farmer context required", "FARMER_CONTEXT_REQUIRED");
    return farmerId;
}
function requireBuyer(buyerId) {
    if (!buyerId)
        throw new ApiError(400, "Buyer context required", "BUYER_CONTEXT_REQUIRED");
    return buyerId;
}
const latestRates = {
    orderBy: { date: "desc" },
    take: 12,
    include: { product: true }
};
export const farmerExperienceService = {
    async dashboard(farmerId) {
        const id = requireFarmer(farmerId);
        const { start, end } = todayRange();
        const [arrivals, sales, payments, rates] = await Promise.all([
            prisma.dailyArrival.count({ where: { farmerId: id, deletedAt: null, status: { not: "SOLD" } } }),
            prisma.sale.aggregate({ where: { farmerId: id, deletedAt: null }, _sum: { farmerPayableAmount: true }, _count: true }),
            prisma.payment.aggregate({ where: { farmerId: id, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }, deletedAt: null }, _sum: { amount: true } }),
            prisma.marketRate.findMany({ ...latestRates, where: { date: { gte: start, lt: end }, deletedAt: null } })
        ]);
        return {
            activeProducts: arrivals,
            totalSales: Number(sales._sum.farmerPayableAmount ?? 0),
            saleCount: sales._count,
            pendingPayments: Number(payments._sum.amount ?? 0),
            todaysMarketRates: rates
        };
    },
    arrivals(farmerId) {
        return prisma.dailyArrival.findMany({
            where: { farmerId: requireFarmer(farmerId), deletedAt: null },
            include: { product: true, dalal: { select: { id: true, businessName: true, apmcName: true, city: true } } },
            orderBy: { arrivalTime: "desc" },
            take: 100
        });
    },
    sales(farmerId) {
        return prisma.sale.findMany({
            where: { farmerId: requireFarmer(farmerId), deletedAt: null },
            include: { arrival: { include: { product: true } }, buyer: { select: { id: true, businessName: true, businessType: true } } },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async payments(farmerId) {
        const id = requireFarmer(farmerId);
        const [saleTotals, received, history] = await Promise.all([
            prisma.sale.aggregate({ where: { farmerId: id, deletedAt: null }, _sum: { farmerPayableAmount: true } }),
            prisma.payment.aggregate({ where: { farmerId: id, status: "PAID", deletedAt: null }, _sum: { amount: true } }),
            prisma.payment.findMany({ where: { farmerId: id, deletedAt: null }, include: { sale: true }, orderBy: { createdAt: "desc" }, take: 100 })
        ]);
        const totalSale = Number(saleTotals._sum.farmerPayableAmount ?? 0);
        const receivedAmount = Number(received._sum.amount ?? 0);
        return { totalSale, received: receivedAmount, pending: Math.max(totalSale - receivedAmount, 0), history };
    },
    marketRates() {
        return prisma.marketRate.findMany({ ...latestRates, where: { deletedAt: null } });
    }
};
export const buyerExperienceService = {
    async dashboard(buyerId) {
        const id = requireBuyer(buyerId);
        const { start, end } = todayRange();
        const [todaysOrders, monthlyPurchase, pendingPayments, activeOrders] = await Promise.all([
            prisma.order.count({ where: { buyerId: id, createdAt: { gte: start, lt: end }, deletedAt: null } }),
            prisma.sale.aggregate({ where: { buyerId: id, deletedAt: null }, _sum: { totalAmount: true }, _count: true }),
            prisma.payment.aggregate({ where: { buyerId: id, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }, deletedAt: null }, _sum: { amount: true } }),
            prisma.order.count({ where: { buyerId: id, status: { in: ["CREATED", "ACCEPTED", "PROCESSING", "OUT_FOR_DELIVERY"] }, deletedAt: null } })
        ]);
        return {
            todaysOrders,
            monthlyPurchase: Number(monthlyPurchase._sum.totalAmount ?? 0),
            purchaseCount: monthlyPurchase._count,
            pendingPayments: Number(pendingPayments._sum.amount ?? 0),
            activeOrders
        };
    },
    orders(buyerId) {
        return prisma.order.findMany({
            where: { buyerId: requireBuyer(buyerId), deletedAt: null },
            include: { dalal: { select: { id: true, businessName: true, apmcName: true, city: true } }, items: { include: { product: true } } },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    purchases(buyerId) {
        return prisma.sale.findMany({
            where: { buyerId: requireBuyer(buyerId), deletedAt: null },
            include: { dalal: { select: { id: true, businessName: true } }, arrival: { include: { product: true } } },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async payments(buyerId) {
        const id = requireBuyer(buyerId);
        const [purchase, paid, history] = await Promise.all([
            prisma.sale.aggregate({ where: { buyerId: id, deletedAt: null }, _sum: { totalAmount: true } }),
            prisma.payment.aggregate({ where: { buyerId: id, status: "PAID", deletedAt: null }, _sum: { amount: true } }),
            prisma.payment.findMany({ where: { buyerId: id, deletedAt: null }, include: { sale: true }, orderBy: { createdAt: "desc" }, take: 100 })
        ]);
        const totalPurchase = Number(purchase._sum.totalAmount ?? 0);
        const paidAmount = Number(paid._sum.amount ?? 0);
        return { totalPurchase, paid: paidAmount, remaining: Math.max(totalPurchase - paidAmount, 0), history };
    }
};
export const adminExperienceService = {
    async dashboard() {
        const { start, end } = todayRange();
        const [dalals, farmers, buyers, arrivals, sales, transactions] = await Promise.all([
            prisma.dalalProfile.count({ where: { deletedAt: null } }),
            prisma.farmerProfile.count({ where: { deletedAt: null } }),
            prisma.buyerProfile.count({ where: { deletedAt: null } }),
            prisma.dailyArrival.count({ where: { arrivalTime: { gte: start, lt: end }, deletedAt: null } }),
            prisma.sale.aggregate({ where: { createdAt: { gte: start, lt: end }, deletedAt: null }, _sum: { totalAmount: true }, _count: true }),
            prisma.payment.aggregate({ where: { deletedAt: null }, _sum: { amount: true }, _count: true })
        ]);
        return {
            totalDalals: dalals,
            totalFarmers: farmers,
            totalBuyers: buyers,
            todaysArrivals: arrivals,
            todaysSales: Number(sales._sum.totalAmount ?? 0),
            todaysSaleCount: sales._count,
            totalTransactions: Number(transactions._sum.amount ?? 0),
            transactionCount: transactions._count
        };
    },
    async users() {
        const [dalals, farmers, buyers] = await Promise.all([
            prisma.dalalProfile.findMany({ where: { deletedAt: null }, include: { user: { select: safeUserSelect } }, orderBy: { createdAt: "desc" }, take: 100 }),
            prisma.farmerProfile.findMany({ where: { deletedAt: null }, include: { user: { select: safeUserSelect }, dalal: { select: { businessName: true } } }, orderBy: { createdAt: "desc" }, take: 100 }),
            prisma.buyerProfile.findMany({ where: { deletedAt: null }, include: { user: { select: safeUserSelect }, dalal: { select: { businessName: true } } }, orderBy: { createdAt: "desc" }, take: 100 })
        ]);
        return { dalals, farmers, buyers };
    },
    async reports() {
        const byProduct = await prisma.sale.groupBy({
            by: ["arrivalId"],
            where: { deletedAt: null },
            _sum: { totalAmount: true, commissionAmount: true },
            _count: true,
            orderBy: { _sum: { totalAmount: "desc" } },
            take: 25
        });
        const pending = await prisma.payment.aggregate({ where: { status: { in: ["PENDING", "PARTIAL", "OVERDUE"] }, deletedAt: null }, _sum: { amount: true }, _count: true });
        const recentSales = await prisma.sale.findMany({
            where: { deletedAt: null },
            include: { dalal: { select: { businessName: true } }, arrival: { include: { product: true } } },
            orderBy: { createdAt: "desc" },
            take: 50
        });
        return { byProduct, pendingPayments: { amount: Number(pending._sum.amount ?? 0), count: pending._count }, recentSales };
    }
};
