import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
function scopeWhere(actor) {
    if (actor.role === "BUYER") {
        if (!actor.buyerId)
            throw new ApiError(400, "Buyer context required", "BUYER_CONTEXT_REQUIRED");
        return { buyerId: actor.buyerId };
    }
    if (!actor.dalalId)
        throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return { dalalId: actor.dalalId };
}
export const orderService = {
    list(actor) {
        return prisma.order.findMany({
            where: { deletedAt: null, ...scopeWhere(actor) },
            include: { buyer: { include: { user: { select: safeUserSelect } } }, dalal: true, items: { include: { product: true } } },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async create(actor, data) {
        // Never trust client-supplied buyerId/dalalId — derive from the
        // authenticated actor so a buyer can't place orders as someone else
        // and a dalal can't attribute an order to another tenant.
        let buyerId;
        let dalalId;
        if (actor.role === "BUYER") {
            if (!actor.buyerId)
                throw new ApiError(400, "Buyer context required", "BUYER_CONTEXT_REQUIRED");
            buyerId = actor.buyerId;
            const buyer = await prisma.buyerProfile.findUnique({ where: { id: buyerId } });
            dalalId = buyer?.dalalId ?? undefined;
        }
        else {
            if (!actor.dalalId)
                throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
            const buyer = await prisma.buyerProfile.findFirst({ where: { id: data.buyerId, dalalId: actor.dalalId } });
            if (!buyer)
                throw new ApiError(404, "Buyer not found for this tenant", "BUYER_NOT_FOUND");
            buyerId = buyer.id;
            dalalId = actor.dalalId;
        }
        const totalAmount = data.items.reduce((sum, item) => sum + item.quantity * item.expectedRate, 0);
        return prisma.order.create({
            data: {
                buyerId,
                dalalId,
                totalAmount,
                deliverySlot: data.deliverySlot,
                deliveryAddress: data.deliveryAddress,
                items: { create: data.items }
            },
            include: { items: true }
        });
    },
    async updateStatus(orderId, actor, status) {
        const order = await prisma.order.findFirst({ where: { id: orderId, deletedAt: null } });
        if (!order)
            throw new ApiError(404, "Order not found", "ORDER_NOT_FOUND");
        const owns = actor.role === "BUYER" ? order.buyerId === actor.buyerId : order.dalalId === actor.dalalId || order.dalalId === null;
        if (!owns)
            throw new ApiError(403, "You do not have permission to modify this order", "FORBIDDEN");
        return prisma.order.update({
            where: { id: orderId },
            data: { status, dalalId: order.dalalId ?? actor.dalalId }
        });
    }
};
