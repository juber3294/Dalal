import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const reportService = {
    async dailySales(dalalId, filters) {
        if (!dalalId)
            throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
        return loadDailySales(dalalId, filters);
    },
    toCsv(rows) {
        const header = ["Date", "Farmer", "Buyer", "Product", "Quantity", "Rate", "Gross", "Commission", "Expenses", "Farmer Payable", "Status"];
        const lines = rows.map((sale) => [
            sale.createdAt.toISOString(),
            sale.farmer.user.name,
            sale.buyer.businessName,
            sale.arrival.product.name,
            sale.arrival.quantity,
            sale.sellingRate,
            sale.totalAmount,
            sale.commissionAmount,
            sale.expenseAmount,
            sale.farmerPayableAmount,
            sale.paymentStatus
        ].join(","));
        return [header.join(","), ...lines].join("\n");
    }
};
function loadDailySales(dalalId, filters) {
    const from = filters?.from ? new Date(filters.from) : undefined;
    const to = filters?.to ? new Date(filters.to) : undefined;
    return prisma.sale.findMany({
        where: {
            dalalId,
            deletedAt: null,
            createdAt: from || to ? { gte: from, lte: to } : undefined,
            farmerId: filters?.farmerId || undefined,
            buyerId: filters?.buyerId || undefined,
            arrival: filters?.productId ? { productId: filters.productId } : undefined
        },
        include: { farmer: { include: { user: { select: safeUserSelect } } }, buyer: { include: { user: { select: safeUserSelect } } }, arrival: { include: { product: true } }, expenses: true, payments: true },
        orderBy: { createdAt: "desc" }
    });
}
