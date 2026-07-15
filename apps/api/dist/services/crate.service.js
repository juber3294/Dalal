import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { safeUserSelect } from "../utils/safe-select.js";
async function balanceFor(dalalId, party) {
    const partyWhere = party.farmerId ? { farmerId: party.farmerId } : { buyerId: party.buyerId };
    const issuedDirection = party.farmerId ? "ISSUED_TO_FARMER" : "ISSUED_TO_BUYER";
    const returnedDirection = party.farmerId ? "RETURNED_BY_FARMER" : "RETURNED_BY_BUYER";
    const [issued, returned] = await Promise.all([
        prisma.crateTransaction.aggregate({ where: { dalalId, ...partyWhere, direction: issuedDirection, deletedAt: null }, _sum: { quantity: true } }),
        prisma.crateTransaction.aggregate({ where: { dalalId, ...partyWhere, direction: returnedDirection, deletedAt: null }, _sum: { quantity: true } })
    ]);
    return (issued._sum.quantity ?? 0) - (returned._sum.quantity ?? 0);
}
export const crateService = {
    list(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return prisma.crateTransaction.findMany({
            where: { dalalId, deletedAt: null },
            include: {
                farmer: { include: { user: { select: safeUserSelect } } },
                buyer: { include: { user: { select: safeUserSelect } } }
            },
            orderBy: { createdAt: "desc" },
            take: 100
        });
    },
    async record(dalalId, input, actorUserId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        if (input.farmerId) {
            const farmer = await prisma.farmerProfile.findFirst({ where: { id: input.farmerId, dalalId, deletedAt: null } });
            if (!farmer)
                throw new ApiError(404, "Farmer not found for this tenant", "FARMER_NOT_FOUND");
        }
        if (input.buyerId) {
            const buyer = await prisma.buyerProfile.findFirst({ where: { id: input.buyerId, dalalId, deletedAt: null } });
            if (!buyer)
                throw new ApiError(404, "Buyer not found for this tenant", "BUYER_NOT_FOUND");
        }
        // A return can't exceed what's currently outstanding for that party. Crate counts are
        // low-frequency/low-stakes compared to payments, so this is a plain check rather than the
        // row-locked pattern used for payment/sale races — a double-submit here just needs a manual
        // correction, not a financial exposure.
        if (input.direction === "RETURNED_BY_FARMER" || input.direction === "RETURNED_BY_BUYER") {
            const balance = await balanceFor(dalalId, input.farmerId ? { farmerId: input.farmerId } : { buyerId: input.buyerId });
            if (input.quantity > balance) {
                throw new ApiError(422, "Return quantity exceeds the outstanding crate balance", "CRATE_RETURN_EXCEEDS_BALANCE", { balance });
            }
        }
        const transaction = await prisma.crateTransaction.create({
            data: {
                dalalId,
                farmerId: input.farmerId,
                buyerId: input.buyerId,
                direction: input.direction,
                quantity: input.quantity,
                note: input.note
            }
        });
        await prisma.auditLog.create({
            data: { userId: actorUserId, entity: "CrateTransaction", entityId: transaction.id, action: "CRATE_TRANSACTION_RECORDED", newValue: transaction }
        });
        return transaction;
    },
    async balances(dalalId) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        const transactions = await prisma.crateTransaction.findMany({
            where: { dalalId, deletedAt: null },
            include: {
                farmer: { include: { user: { select: safeUserSelect } } },
                buyer: { include: { user: { select: safeUserSelect } } }
            }
        });
        const farmerBalances = new Map();
        const buyerBalances = new Map();
        for (const tx of transactions) {
            const sign = tx.direction.startsWith("ISSUED") ? 1 : -1;
            if (tx.farmerId) {
                const entry = farmerBalances.get(tx.farmerId) ?? { farmer: tx.farmer, balance: 0 };
                entry.balance += sign * tx.quantity;
                farmerBalances.set(tx.farmerId, entry);
            }
            if (tx.buyerId) {
                const entry = buyerBalances.get(tx.buyerId) ?? { buyer: tx.buyer, balance: 0 };
                entry.balance += sign * tx.quantity;
                buyerBalances.set(tx.buyerId, entry);
            }
        }
        return {
            farmers: Array.from(farmerBalances.entries()).map(([farmerId, value]) => ({ farmerId, ...value })),
            buyers: Array.from(buyerBalances.entries()).map(([buyerId, value]) => ({ buyerId, ...value }))
        };
    }
};
