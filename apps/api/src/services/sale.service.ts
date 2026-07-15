import { Prisma } from "@prisma/client";
import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ArrivalStatuses, PaymentStatuses } from "../types/domain.js";
import { ApiError } from "../utils/api-error.js";
import { calculateSaleTotals } from "../utils/money.js";
import { marketRateService } from "./market-rate.service.js";
import { settlementService } from "./settlement.service.js";
import { logger } from "../config/logger.js";

const saleWithRelations = {
  payments: true,
  expenses: true,
  farmer: { include: { user: { select: safeUserSelect } } },
  buyer: { include: { user: { select: safeUserSelect } } },
  arrival: { include: { product: true } }
} satisfies Prisma.SaleInclude;

export const saleService = {
  list(dalalId?: string) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.sale.findMany({
      where: { dalalId, deletedAt: null },
      include: {
        farmer: { include: { user: { select: safeUserSelect } } },
        buyer: { include: { user: { select: safeUserSelect } } },
        arrival: { include: { product: true } },
        payments: true,
        expenses: true
      },
      orderBy: { createdAt: "desc" },
      take: 100
    });
  },

  async create(
    dalalId: string | undefined,
    data: {
      arrivalId: string;
      buyerId: string;
      quantity: number;
      sellingRate: number;
      rateUnit: "KG" | "MANN";
      containerCount: number;
      tareWeightPerContainerKg: number;
      wastagePercent: number;
      commissionRate: number;
      expenses: { label: string; amount: number }[];
      clientMutationId?: string;
    },
    actorUserId?: string
  ) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");

    // Offline-sync replay guard: a mutation retried after a dropped response (not an actual
    // duplicate submission) must resolve to the same row instead of double-selling the arrival.
    if (data.clientMutationId) {
      const existingSale = await prisma.sale.findUnique({
        where: { clientMutationId: data.clientMutationId },
        include: saleWithRelations
      });
      if (existingSale) return existingSale;
    }

    const arrival = await prisma.dailyArrival.findFirst({
      where: { id: data.arrivalId, dalalId, deletedAt: null }
    });
    if (!arrival) throw new ApiError(404, "Arrival not found", "ARRIVAL_NOT_FOUND");
    if (arrival.status === ArrivalStatuses.SOLD) throw new ApiError(409, "Arrival is already fully sold", "ARRIVAL_ALREADY_SOLD");

    const buyer = await prisma.buyerProfile.findFirst({ where: { id: data.buyerId, dalalId, deletedAt: null } });
    if (!buyer) throw new ApiError(404, "Buyer not found for this tenant", "BUYER_NOT_FOUND");

    const dalal = await prisma.dalalProfile.findUnique({ where: { id: dalalId } });
    if (!dalal) throw new ApiError(404, "Dalal not found", "DALAL_NOT_FOUND");

    const totals = calculateSaleTotals(data);
    if (totals.billableWeightKg <= 0) {
      throw new ApiError(422, "Tare and wastage deductions leave nothing left to bill", "INVALID_SALE_TOTALS", { totals });
    }
    if (totals.finalFarmerPayment < 0) {
      throw new ApiError(422, "Commission and expenses cannot exceed sale amount", "INVALID_SALE_TOTALS", { totals });
    }

    return prisma.$transaction(async (tx) => {
      if (data.clientMutationId) {
        const existingSale = await tx.sale.findUnique({ where: { clientMutationId: data.clientMutationId }, include: saleWithRelations });
        if (existingSale) return existingSale;
      }

      // Lock the arrival row so concurrent split-sale submissions serialize instead of both
      // reading the same "remaining quantity" and jointly overselling the arrival.
      await tx.$queryRaw`SELECT id FROM daily_arrivals WHERE id = ${data.arrivalId} FOR UPDATE`;

      const soldSoFar = await tx.sale.aggregate({
        where: { arrivalId: data.arrivalId, deletedAt: null },
        _sum: { quantity: true }
      });
      const remaining = Number(arrival.quantity) - Number(soldSoFar._sum.quantity ?? 0);
      if (data.quantity > remaining) {
        throw new ApiError(422, "Sale quantity exceeds the arrival's remaining quantity", "INVALID_SALE_QUANTITY", { remaining });
      }

      // Clears outstanding advances oldest-issue-date-first, interest before principal on each,
      // against this sale's farmer payout.
      const settlement = await settlementService.executeSettlement(tx, dalalId, arrival.farmerId, totals.finalFarmerPayment);
      const actualPayout = settlement.payoutAfterSettlement;
      const advanceDeduction = settlement.totalCleared;

      const paymentsInput: Prisma.PaymentUncheckedCreateWithoutSaleInput[] = [
        {
          farmerId: arrival.farmerId,
          amount: actualPayout,
          paymentType: "BANK_TRANSFER",
          status: PaymentStatuses.PENDING
        },
        {
          buyerId: data.buyerId,
          amount: totals.grossAmount,
          paymentType: "BANK_TRANSFER",
          status: PaymentStatuses.PENDING
        }
      ];

      if (advanceDeduction > 0) {
        // Record the deduction (principal + any accrued interest) as a paid ADJUSTMENT for full audit trail
        paymentsInput.push({
          farmerId: arrival.farmerId,
          amount: advanceDeduction,
          paymentType: "ADJUSTMENT",
          status: PaymentStatuses.PAID,
          paidAt: new Date()
        });
      }

      const billNumber = await nextBillNumber(tx, dalalId, dalal.apmcName);

      const sale = await tx.sale.create({
        data: {
          dalalId,
          farmerId: arrival.farmerId,
          buyerId: data.buyerId,
          arrivalId: data.arrivalId,
          quantity: data.quantity,
          sellingRate: data.sellingRate,
          rateUnit: data.rateUnit,
          containerCount: data.containerCount,
          tareWeightPerContainerKg: data.tareWeightPerContainerKg,
          wastagePercent: data.wastagePercent,
          totalAmount: totals.grossAmount,
          commissionAmount: totals.commissionAmount,
          expenseAmount: totals.expenseTotal,
          farmerPayableAmount: totals.finalFarmerPayment,
          paymentStatus: PaymentStatuses.PENDING,
          billNumber,
          clientMutationId: data.clientMutationId,
          expenses: {
            create: data.expenses.map((expense) => ({
              dalalId,
              label: expense.label,
              amount: expense.amount
            }))
          },
          payments: {
            create: paymentsInput
          }
        },
        include: { payments: true, expenses: true, farmer: { include: { user: { select: safeUserSelect } } }, buyer: { include: { user: { select: safeUserSelect } } }, arrival: { include: { product: true } } }
      });

      const remainingAfterSale = remaining - data.quantity;
      await tx.dailyArrival.update({
        where: { id: data.arrivalId },
        data: { status: remainingAfterSale <= 0 ? ArrivalStatuses.SOLD : ArrivalStatuses.PARTIALLY_SOLD }
      });

      await tx.farmerProfile.update({
        where: { id: arrival.farmerId },
        data: {
          totalBusiness: { increment: totals.grossAmount },
          pendingAmount: { increment: actualPayout }
        }
      });

      await tx.auditLog.create({
        data: {
          userId: actorUserId,
          entity: "Sale",
          entityId: sale.id,
          action: "SALE_CREATED",
          newValue: sale
        }
      });

      await tx.notification.create({
        data: {
          userId: sale.farmer.userId,
          type: "SALE_COMPLETED",
          channel: "WHATSAPP",
          title: "Sale completed",
          message: `Hello ${sale.farmer.user.name}, your ${sale.arrival.product.name} sale completed. Quantity: ${sale.quantity} KG. Rate: Rs ${sale.sellingRate}/${sale.rateUnit === "MANN" ? "mann" : "kg"}. Final Amount: Rs ${sale.farmerPayableAmount}.`,
          status: "RECEIVED",
          metadata: { saleId: sale.id }
        }
      });

      return sale;
    }).then(async (sale) => {
      // Best-effort: today's market rate is derived from this dalal's own completed sales, so a
      // failure here must never fail the sale itself.
      await refreshMarketRateForProduct(sale.arrival.product.id).catch((err) => {
        logger.error({ err, productId: sale.arrival.product.id }, "Failed to refresh market rate after sale");
      });
      return sale;
    });
  }
};

/**
 * Bill number printed on the farmer receipt / buyer invoice, e.g. "JAM-2026-00042". Scoped
 * per dalal (not globally unique) to mirror a real dalal's own physical bill book. Allocated
 * from the highest existing number for this dalal+year inside the caller's transaction — a
 * concurrent race lands on the same number and fails on the `[dalalId, billNumber]` unique
 * constraint rather than silently duplicating, matching the existing `nextArrivalNumber` pattern.
 */
async function nextBillNumber(tx: Prisma.TransactionClient, dalalId: string, apmcName: string) {
  const year = new Date().getFullYear();
  const prefix = `${apmcCode(apmcName)}-${year}-`;
  const latest = await tx.sale.findFirst({
    where: { dalalId, billNumber: { startsWith: prefix } },
    orderBy: { billNumber: "desc" }
  });
  const next = latest ? Number(latest.billNumber.replace(prefix, "")) + 1 : 1;
  return `${prefix}${String(next).padStart(5, "0")}`;
}

function apmcCode(apmcName: string) {
  const code = apmcName
    .split(/\s+/)
    .filter((word) => word.toUpperCase() !== "APMC")
    .map((word) => word[0])
    .join("")
    .toUpperCase();
  return code || "APMC";
}

/**
 * Recomputes today's MarketRate row for a product from actual completed sales (min/max/avg
 * selling rate, total quantity). Demand level is a simple heuristic on today's sale count for
 * this product — not external market data, just a derived signal from this dalal's own activity.
 */
async function refreshMarketRateForProduct(productId: string) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const aggregate = await prisma.sale.aggregate({
    where: { arrival: { productId }, createdAt: { gte: startOfToday }, deletedAt: null },
    _min: { sellingRate: true },
    _max: { sellingRate: true },
    _avg: { sellingRate: true },
    _sum: { quantity: true },
    _count: true
  });

  if (aggregate._min.sellingRate === null || aggregate._max.sellingRate === null || aggregate._avg.sellingRate === null) return;

  const demandLevel = aggregate._count >= 5 ? "HIGH" : aggregate._count >= 2 ? "MEDIUM" : "LOW";

  await marketRateService.upsert({
    productId,
    date: startOfToday,
    minPrice: Number(aggregate._min.sellingRate),
    maxPrice: Number(aggregate._max.sellingRate),
    averagePrice: Number(aggregate._avg.sellingRate),
    arrivalQuantity: Number(aggregate._sum.quantity ?? 0),
    demandLevel
  });
}
