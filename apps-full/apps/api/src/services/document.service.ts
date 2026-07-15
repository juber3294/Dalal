import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import {
  createLetterheadDocument,
  collectPdfBuffer,
  drawLetterhead,
  drawMetaRow,
  drawPartyBlock,
  drawItemsTable,
  drawSignatureFooter,
  formatCurrency
} from "./pdf/letterhead.js";

export const documentService = {
  async farmerReceipt(dalalId: string | undefined, saleId: string) {
    const sale = await loadSale(dalalId, saleId);
    const doc = createLetterheadDocument();

    drawLetterhead(doc, sale.dalal, "FARMER RECEIPT");
    drawMetaRow(doc, { billNumber: sale.billNumber, date: sale.createdAt, lotNumber: sale.arrival.arrivalNumber });
    drawPartyBlock(doc, "Farmer", [sale.farmer.user.name, `${sale.farmer.village} · ${sale.farmer.user.mobile}`]);
    drawPartyBlock(doc, "Sold To (Buyer)", [sale.buyer.businessName, sale.buyer.user.mobile]);

    drawItemsTable(
      doc,
      [
        {
          label: sale.arrival.product.name,
          qty: `${sale.quantity} ${sale.rateUnit === "MANN" ? "mann" : "kg"}`,
          rate: formatCurrency(sale.sellingRate),
          amount: formatCurrency(sale.totalAmount)
        }
      ],
      buildDeductionRows(sale),
      "Net Payable to Farmer",
      formatCurrency(sale.farmerPayableAmount)
    );

    drawSignatureFooter(doc, sale.dalal, "Farmer Signature");
    doc.end();
    return collectPdfBuffer(doc);
  },

  async buyerInvoice(dalalId: string | undefined, saleId: string) {
    const sale = await loadSale(dalalId, saleId);
    const doc = createLetterheadDocument();

    drawLetterhead(doc, sale.dalal, "BUYER INVOICE");
    drawMetaRow(doc, { billNumber: sale.billNumber, date: sale.createdAt, lotNumber: sale.arrival.arrivalNumber });
    drawPartyBlock(doc, "Buyer", [sale.buyer.businessName, sale.buyer.user.mobile]);
    drawPartyBlock(doc, "Purchased From (Farmer)", [sale.farmer.user.name, `${sale.farmer.village} · ${sale.farmer.user.mobile}`]);

    drawItemsTable(
      doc,
      [
        {
          label: sale.arrival.product.name,
          qty: `${sale.quantity} ${sale.rateUnit === "MANN" ? "mann" : "kg"}`,
          rate: formatCurrency(sale.sellingRate),
          amount: formatCurrency(sale.totalAmount)
        }
      ],
      [],
      "Total Payable",
      formatCurrency(sale.totalAmount)
    );

    drawSignatureFooter(doc, sale.dalal, "Buyer Signature");
    doc.end();
    return collectPdfBuffer(doc);
  },

  async paymentReminder(dalalId: string | undefined, paymentId: string) {
    const payment = await loadPayment(dalalId, paymentId);
    const doc = createLetterheadDocument();

    const partyName = payment.farmer ? payment.farmer.user.name : payment.buyer!.businessName;
    const partyContact = payment.farmer ? `${payment.farmer.village} · ${payment.farmer.user.mobile}` : payment.buyer!.user.mobile;

    drawLetterhead(doc, payment.sale.dalal, "PAYMENT REMINDER");
    drawMetaRow(doc, { billNumber: payment.sale.billNumber, date: payment.createdAt, lotNumber: payment.sale.arrival.arrivalNumber });
    drawPartyBlock(doc, payment.farmer ? "Farmer" : "Buyer", [partyName, partyContact]);

    drawItemsTable(
      doc,
      [
        {
          label: `${payment.sale.arrival.product.name} — ${payment.paymentType}`,
          qty: "",
          rate: "",
          amount: formatCurrency(payment.amount)
        }
      ],
      [],
      "Amount Due",
      formatCurrency(payment.amount)
    );

    drawSignatureFooter(doc, payment.sale.dalal, `${payment.farmer ? "Farmer" : "Buyer"} Acknowledgement`);
    doc.end();
    return collectPdfBuffer(doc);
  }
};

function buildDeductionRows(sale: Awaited<ReturnType<typeof loadSale>>) {
  const rows = sale.expenses.map((expense) => ({ label: expense.label, amount: formatCurrency(expense.amount) }));
  rows.push({ label: "Commission", amount: formatCurrency(sale.commissionAmount) });
  if (Number(sale.wastagePercent) > 0) {
    rows.push({ label: `Wastage (${sale.wastagePercent}%)`, amount: "adjusted in qty" });
  }
  if (sale.containerCount > 0) {
    rows.push({ label: `Tara (${sale.containerCount} × ${sale.tareWeightPerContainerKg}kg)`, amount: "adjusted in qty" });
  }
  return rows;
}

async function loadSale(dalalId: string | undefined, saleId: string) {
  if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
  const sale = await prisma.sale.findFirst({
    where: { id: saleId, dalalId, deletedAt: null },
    include: {
      dalal: true,
      farmer: { include: { user: { select: safeUserSelect } } },
      buyer: { include: { user: { select: safeUserSelect } } },
      arrival: { include: { product: true } },
      expenses: true
    }
  });
  if (!sale) throw new ApiError(404, "Sale not found", "SALE_NOT_FOUND");
  return sale;
}

async function loadPayment(dalalId: string | undefined, paymentId: string) {
  if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, sale: { dalalId }, deletedAt: null },
    include: {
      farmer: { include: { user: { select: safeUserSelect } } },
      buyer: { include: { user: { select: safeUserSelect } } },
      sale: { include: { dalal: true, arrival: { include: { product: true } } } }
    }
  });
  if (!payment) throw new ApiError(404, "Payment not found", "PAYMENT_NOT_FOUND");
  return payment;
}
