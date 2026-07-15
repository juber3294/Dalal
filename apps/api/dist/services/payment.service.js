import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { roundMoney } from "../utils/money.js";
export const paymentService = {
    list(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.payment.findMany({
            where: { sale: { dalalId }, deletedAt: null },
            include: {
                farmer: { include: { user: { select: safeUserSelect } } },
                buyer: { include: { user: { select: safeUserSelect } } },
                sale: { include: { arrival: { include: { product: true } } } }
            },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async getById(dalalId, id) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const payment = await prisma.payment.findFirst({
            where: { id, sale: { dalalId }, deletedAt: null },
            include: {
                farmer: { include: { user: { select: safeUserSelect } } },
                buyer: { include: { user: { select: safeUserSelect } } },
                sale: { include: { arrival: { include: { product: true } } } }
            }
        });
        if (!payment)
            throw new ApiError(404, "Payment not found", "PAYMENT_NOT_FOUND");
        return payment;
    },
    async record(dalalId, input, actorUserId, idempotencyKey) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        if (idempotencyKey) {
            const existing = await prisma.payment.findUnique({ where: { idempotencyKey } });
            if (existing)
                return existing;
        }
        const sale = await prisma.sale.findFirst({
            where: { id: input.saleId, dalalId, deletedAt: null },
            include: { farmer: { include: { user: { select: safeUserSelect } } }, buyer: { include: { user: { select: safeUserSelect } } }, arrival: { include: { product: true } } }
        });
        if (!sale)
            throw new ApiError(404, "Sale not found", "SALE_NOT_FOUND");
        const partyWhere = input.party === "FARMER" ? { farmerId: sale.farmerId } : { buyerId: sale.buyerId };
        return prisma.$transaction(async (tx) => {
            // Re-check under the transaction in case a concurrent request already used this key.
            if (idempotencyKey) {
                const existing = await tx.payment.findUnique({ where: { idempotencyKey } });
                if (existing)
                    return existing;
            }
            // Lock the sale row so concurrent payment submissions for the same sale serialize instead
            // of both reading the same "already paid" total and jointly overpaying it.
            await tx.$queryRaw `SELECT id FROM sales WHERE id = ${sale.id} FOR UPDATE`;
            const paid = await tx.payment.aggregate({
                where: { saleId: sale.id, status: "PAID", deletedAt: null, ...partyWhere },
                _sum: { amount: true }
            });
            const totalDue = input.party === "FARMER" ? Number(sale.farmerPayableAmount) : Number(sale.totalAmount);
            const alreadyPaid = Number(paid._sum.amount ?? 0);
            const outstanding = roundMoney(totalDue - alreadyPaid);
            if (input.amount > outstanding) {
                throw new ApiError(422, "Payment amount exceeds outstanding balance", "PAYMENT_EXCEEDS_OUTSTANDING", {
                    totalDue,
                    alreadyPaid,
                    outstanding
                });
            }
            const payment = await tx.payment.create({
                data: {
                    saleId: sale.id,
                    farmerId: input.party === "FARMER" ? sale.farmerId : undefined,
                    buyerId: input.party === "BUYER" ? sale.buyerId : undefined,
                    amount: input.amount,
                    paymentType: input.paymentType,
                    status: "PAID",
                    paidAt: input.paidAt ?? new Date(),
                    idempotencyKey
                }
            });
            if (input.party === "FARMER") {
                await tx.farmerProfile.update({
                    where: { id: sale.farmerId },
                    data: { pendingAmount: { decrement: input.amount > outstanding ? outstanding : input.amount } }
                });
            }
            const nextOutstanding = roundMoney(outstanding - input.amount);
            if (input.party === "BUYER") {
                await tx.sale.update({
                    where: { id: sale.id },
                    data: { paymentStatus: nextOutstanding === 0 ? "PAID" : "PARTIAL" }
                });
            }
            await tx.auditLog.create({
                data: { userId: actorUserId, entity: "Payment", entityId: payment.id, action: "PAYMENT_RECEIVED", newValue: payment }
            });
            await tx.notification.create({
                data: {
                    userId: input.party === "FARMER" ? sale.farmer.userId : sale.buyer.userId,
                    type: "PAYMENT_RECEIVED",
                    channel: "WHATSAPP",
                    title: "Payment received",
                    message: `Payment of Rs ${input.amount} recorded for ${sale.arrival.product.name}.`,
                    status: "RECEIVED",
                    metadata: { saleId: sale.id, paymentId: payment.id, party: input.party }
                }
            });
            return payment;
        });
    }
};
