import { prisma } from "../config/prisma.js";
export const intelligenceService = {
    async generateDaily(date = new Date(), dalalId) {
        const day = startOfDay(date);
        const next = new Date(day);
        next.setDate(next.getDate() + 1);
        const products = await prisma.product.findMany({ where: { status: "ACTIVE", deletedAt: null } });
        const snapshots = [];
        for (const product of products) {
            const [sales, arrivals, orders, rate] = await Promise.all([
                prisma.sale.aggregate({
                    where: { dalalId, arrival: { productId: product.id }, createdAt: { gte: day, lt: next }, deletedAt: null },
                    _sum: { totalAmount: true }
                }),
                prisma.dailyArrival.aggregate({
                    where: { dalalId, productId: product.id, arrivalTime: { gte: day, lt: next }, deletedAt: null },
                    _sum: { quantity: true }
                }),
                prisma.orderItem.aggregate({
                    where: { productId: product.id, order: { dalalId, createdAt: { gte: day, lt: next }, deletedAt: null } },
                    _sum: { quantity: true }
                }),
                prisma.marketRate.findFirst({ where: { productId: product.id }, orderBy: { date: "desc" } })
            ]);
            const arrivalQuantity = Number(arrivals._sum.quantity ?? 0);
            const orderQuantity = Number(orders._sum.quantity ?? 0);
            const demandTrend = orderQuantity > arrivalQuantity ? "HIGH" : orderQuantity > arrivalQuantity * 0.5 ? "MEDIUM" : "LOW";
            const supplyTrend = arrivalQuantity > orderQuantity * 1.4 ? "HIGH" : arrivalQuantity > 0 ? "MEDIUM" : "LOW";
            const expectedPriceChange = demandTrend === "HIGH" && supplyTrend === "LOW" ? 8 : demandTrend === "LOW" && supplyTrend === "HIGH" ? -5 : 2;
            const existing = await prisma.marketIntelligenceSnapshot.findFirst({
                where: { productId: product.id, date: day, dalalId: dalalId ?? null }
            });
            const payload = {
                averagePrice: rate?.averagePrice ?? 0,
                demandTrend,
                supplyTrend,
                arrivalQuantity,
                orderQuantity,
                salesQuantity: Number(sales._sum.totalAmount ?? 0),
                predictedDemand: demandTrend,
                expectedPriceChange,
                signals: { source: ["sales", "arrivals", "orders"], generatedAt: new Date().toISOString() }
            };
            snapshots.push(existing
                ? await prisma.marketIntelligenceSnapshot.update({
                    where: { id: existing.id },
                    data: payload,
                    include: { product: true }
                })
                : await prisma.marketIntelligenceSnapshot.create({
                    data: {
                        dalalId,
                        productId: product.id,
                        date: day,
                        ...payload
                    },
                    include: { product: true }
                }));
        }
        return snapshots;
    },
    list(dalalId) {
        return prisma.marketIntelligenceSnapshot.findMany({
            where: { OR: [{ dalalId }, { dalalId: null }] },
            include: { product: true },
            orderBy: { date: "desc" },
            take: 100
        });
    }
};
function startOfDay(date) {
    const copy = new Date(date);
    copy.setHours(0, 0, 0, 0);
    return copy;
}
