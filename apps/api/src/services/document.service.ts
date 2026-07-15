import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { settlementService } from "./settlement.service.js";
import {
  createLetterheadDocument,
  collectPdfBuffer,
  drawLetterhead,
  drawMetaRow,
  drawPartyBlock,
  drawItemsTable,
  drawSignatureFooter,
  formatCurrency,
  formatDate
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
  },

  /**
   * Ledger statement reachable via a signed link (see utils/signed-link.ts) rather than
   * requireAuth — the WhatsApp user requesting it has no bearer token. Takes only `farmerId`
   * (no dalalId scoping) since the signature itself is what authorizes access to this farmer's
   * own ledger; the farmer's own `dalalId` is resolved from the record.
   */
  async ledgerStatement(farmerId: string) {
    const farmer = await prisma.farmerProfile.findUnique({
      where: { id: farmerId },
      include: { user: { select: safeUserSelect }, dalal: true }
    });
    if (!farmer || !farmer.dalal) throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");

    const outstanding = await prisma.farmerAdvance.findMany({
      where: { farmerId, dalalId: farmer.dalalId!, settledAt: null, deletedAt: null },
      orderBy: { createdAt: "asc" }
    });

    const now = new Date();
    const breakdowns = outstanding.map((advance) => settlementService.calculateAccruedInterest(advance, now));
    const totalOutstanding = breakdowns.reduce((sum, b) => sum + b.total, 0);
    const pendingFromSales = Number(farmer.pendingAmount);

    const doc = createLetterheadDocument();
    drawLetterhead(doc, farmer.dalal, "LEDGER STATEMENT");
    drawMetaRow(doc, { billNumber: `LEDGER-${farmer.farmerCode}`, date: now });
    drawPartyBlock(doc, "Farmer", [farmer.user.name, `${farmer.village} · ${farmer.user.mobile}`]);

    const items =
      outstanding.length > 0
        ? breakdowns.map((breakdown, index) => ({
            label: `Advance dated ${formatDate(outstanding[index].createdAt)}${Number(outstanding[index].interestRatePa) > 0 ? ` (${outstanding[index].interestRatePa}% p.a.)` : ""}`,
            qty: "",
            rate: "",
            amount: formatCurrency(breakdown.total)
          }))
        : [{ label: "No outstanding advances", qty: "", rate: "", amount: formatCurrency(0) }];
    items.push({ label: "Pending sale settlements (payable to you)", qty: "", rate: "", amount: formatCurrency(pendingFromSales) });

    drawItemsTable(doc, items, [], "Net Position (+ owed to you / - owed by you)", formatCurrency(pendingFromSales - totalOutstanding));

    drawSignatureFooter(doc, farmer.dalal, "Farmer Acknowledgement");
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
