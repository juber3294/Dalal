import { safeUserSelect } from "../utils/safe-select.js";
import PDFDocument from "pdfkit";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
export const documentService = {
    async farmerReceipt(dalalId, saleId) {
        const sale = await loadSale(dalalId, saleId);
        return buildPdf([
            sale.dalal.apmcName,
            `Dalal: ${sale.dalal.businessName}`,
            `Farmer: ${sale.farmer.user.name}`,
            `Product: ${sale.arrival.product.name}`,
            `Weight: ${sale.arrival.quantity} ${sale.arrival.unit}`,
            `Rate: Rs ${sale.sellingRate}`,
            `Gross Amount: Rs ${sale.totalAmount}`,
            `Commission: Rs ${sale.commissionAmount}`,
            `Expenses: Rs ${sale.expenseAmount}`,
            `Final Amount: Rs ${sale.farmerPayableAmount}`
        ]);
    },
    async buyerInvoice(dalalId, saleId) {
        const sale = await loadSale(dalalId, saleId);
        return buildPdf([
            sale.dalal.apmcName,
            `Invoice For: ${sale.buyer.businessName}`,
            `Buyer Mobile: ${sale.buyer.user.mobile}`,
            `Product: ${sale.arrival.product.name}`,
            `Quantity: ${sale.arrival.quantity} ${sale.arrival.unit}`,
            `Rate: Rs ${sale.sellingRate}`,
            `Total: Rs ${sale.totalAmount}`,
            `Payment Status: ${sale.paymentStatus}`
        ]);
    }
};
async function loadSale(dalalId, saleId) {
    if (!dalalId)
        throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    const sale = await prisma.sale.findFirst({
        where: { id: saleId, dalalId, deletedAt: null },
        include: {
            dalal: true,
            farmer: { include: { user: { select: safeUserSelect } } },
            buyer: { include: { user: { select: safeUserSelect } } },
            arrival: { include: { product: true } }
        }
    });
    if (!sale)
        throw new ApiError(404, "Sale not found", "SALE_NOT_FOUND");
    return sale;
}
function buildPdf(lines) {
    const doc = new PDFDocument({ margin: 48 });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.fontSize(18).text("Digital APMC", { align: "center" });
    doc.moveDown();
    lines.forEach((line) => doc.fontSize(12).text(line));
    doc.end();
    return new Promise((resolve) => {
        doc.on("end", () => resolve(Buffer.concat(chunks)));
    });
}
