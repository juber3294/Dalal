import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const matchingService = {
    async generateForOrder(orderId, actor) {
        const order = await prisma.order.findUnique({
            where: { id: orderId },
            include: { buyer: true, items: { include: { product: true } } }
        });
        if (!order)
            throw new ApiError(404, "Order not found", "ORDER_NOT_FOUND");
        const owns = actor.role === "BUYER" ? order.buyerId === actor.buyerId : order.dalalId === actor.dalalId || order.dalalId === null;
        if (!owns)
            throw new ApiError(403, "You do not have permission to access this order", "FORBIDDEN");
        const created = [];
        for (const item of order.items) {
            const arrivals = await prisma.dailyArrival.findMany({
                where: {
                    productId: item.productId,
                    status: { in: ["PENDING", "READY_FOR_SALE", "PARTIALLY_SOLD"] },
                    deletedAt: null
                },
                include: { dalal: true, product: true, sales: { where: { deletedAt: null }, select: { quantity: true } } },
                take: 10
            });
            for (const arrival of arrivals) {
                // A partially-sold arrival's true availability is what's left, not its original quantity.
                const soldSoFar = arrival.sales.reduce((sum, sale) => sum + Number(sale.quantity), 0);
                const availableQuantity = Math.max(0, Number(arrival.quantity) - soldSoFar);
                if (availableQuantity <= 0)
                    continue;
                const quantityScore = Math.min(availableQuantity / Number(item.quantity), 1) * 45;
                const priceScore = Math.max(0, 35 - Math.abs(Number(item.expectedRate) - Number(item.expectedRate)) * 2);
                const locationScore = order.buyer.address && arrival.dalal.city && order.buyer.address.includes(arrival.dalal.city) ? 20 : 12;
                const matchScore = Math.min(100, quantityScore + priceScore + locationScore);
                created.push(await prisma.demandMatch.create({
                    data: {
                        orderId: order.id,
                        orderItemId: item.id,
                        dalalId: arrival.dalalId,
                        arrivalId: arrival.id,
                        availableQuantity,
                        suggestedRate: item.expectedRate,
                        matchScore,
                        reasons: {
                            product: item.product.name,
                            quantityScore,
                            priceScore,
                            locationScore
                        }
                    },
                    include: { dalal: true, arrival: { include: { product: true } }, orderItem: { include: { product: true } } }
                }));
            }
        }
        return created.sort((a, b) => Number(b.matchScore) - Number(a.matchScore));
    },
    listForDalal(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.demandMatch.findMany({
            where: { dalalId },
            include: { order: { include: { buyer: true } }, orderItem: { include: { product: true } }, arrival: true },
            orderBy: { matchScore: "desc" },
            take: 100
        });
    }
};
