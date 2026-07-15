import PDFDocument from "pdfkit";

const PAGE_MARGIN = 42;
const INK = "#1e293b";
const MUTED = "#64748b";
const RULE = "#cbd5e1";
const ACCENT = "#0f766e";

export type DalalLetterheadInfo = {
  businessName: string;
  apmcName: string;
  licenseNumber: string;
  city: string;
};

// pdfkit's built-in Helvetica font (WinAnsi encoding) has no ₹ glyph — Intl's "INR" currency
// style renders as a broken superscript, so format the amount ourselves with an ASCII "Rs" tag.
const amountFormatter = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric" });

export function formatCurrency(value: number | string | { toString(): string }) {
  return `Rs ${amountFormatter.format(Number(value))}`;
}

export function formatDate(value: Date | string) {
  return dateFormatter.format(new Date(value));
}

/** Draws the letterhead's vector logo mark + APMC/dalal identity block, then a ruled divider. */
export function drawLetterhead(doc: PDFKit.PDFDocument, dalal: DalalLetterheadInfo, documentTitle: string) {
  const left = doc.page.margins.left;
  const top = doc.page.margins.top;
  const initials = dalal.businessName
    .split(/\s+/)
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  doc.roundedRect(left, top, 46, 46, 8).fill(ACCENT);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(18).text(initials, left, top + 14, { width: 46, align: "center" });

  const textLeft = left + 58;
  doc.fillColor(INK).font("Helvetica-Bold").fontSize(15).text(dalal.apmcName, textLeft, top, { width: 320 });
  doc.fillColor(MUTED).font("Helvetica").fontSize(9)
    .text(`${dalal.businessName}  ·  License No. ${dalal.licenseNumber}  ·  ${dalal.city}`, textLeft, top + 19, { width: 320 });

  doc.fillColor(ACCENT).font("Helvetica-Bold").fontSize(13)
    .text(documentTitle, left, top + 4, { width: doc.page.width - left - doc.page.margins.right, align: "right" });

  const ruleY = top + 54;
  doc.moveTo(left, ruleY).lineTo(doc.page.width - doc.page.margins.right, ruleY).lineWidth(1.2).strokeColor(ACCENT).stroke();
  doc.y = ruleY + 14;
}

/** Bill number / date / lot reference row, right below the letterhead. */
export function drawMetaRow(doc: PDFKit.PDFDocument, meta: { billNumber: string; date: Date | string; lotNumber?: string }) {
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;
  const y = doc.y;

  const cells = [
    ["Bill No.", meta.billNumber],
    ["Date", formatDate(meta.date)],
    ...(meta.lotNumber ? [["Lot No.", meta.lotNumber]] : [])
  ];
  const cellWidth = width / cells.length;

  cells.forEach(([label, value], index) => {
    const x = left + index * cellWidth;
    doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(label.toUpperCase(), x, y, { width: cellWidth });
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(value, x, y + 11, { width: cellWidth });
  });

  doc.y = y + 34;
}

/** A labelled party block (farmer/buyer identity lines). */
export function drawPartyBlock(doc: PDFKit.PDFDocument, label: string, lines: string[]) {
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;
  const y = doc.y;

  doc.roundedRect(left, y, width, 16 + lines.length * 14, 6).fillOpacity(0.05).fill(ACCENT).fillOpacity(1);
  doc.fillColor(ACCENT).font("Helvetica-Bold").fontSize(8).text(label.toUpperCase(), left + 10, y + 8);
  lines.forEach((line, index) => {
    doc.fillColor(INK).font("Helvetica").fontSize(10).text(line, left + 10, y + 22 + index * 14, { width: width - 20 });
  });

  doc.y = y + 24 + lines.length * 14;
}

export type ItemRow = { label: string; qty: string; rate: string; amount: string };
export type DeductionRow = { label: string; amount: string };

/** Ruled commodity table (qty/rate/amount) followed by a deductions section and bold net payable. */
export function drawItemsTable(
  doc: PDFKit.PDFDocument,
  items: ItemRow[],
  deductions: DeductionRow[],
  netLabel: string,
  netAmount: string
) {
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;
  const colX = { label: left, qty: left + width * 0.42, rate: left + width * 0.62, amount: left + width * 0.8 };
  const colWidth = { label: width * 0.4, qty: width * 0.18, rate: width * 0.16, amount: width * 0.2 };

  let y = doc.y + 6;
  doc.fillColor("#ffffff").rect(left, y, width, 20).fill(ACCENT);
  doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(9);
  doc.text("COMMODITY", colX.label + 8, y + 6, { width: colWidth.label });
  doc.text("QTY", colX.qty, y + 6, { width: colWidth.qty, align: "right" });
  doc.text("RATE", colX.rate, y + 6, { width: colWidth.rate, align: "right" });
  doc.text("AMOUNT", colX.amount, y + 6, { width: colWidth.amount - 8, align: "right" });
  y += 20;

  items.forEach((item) => {
    doc.fillColor(INK).font("Helvetica").fontSize(10);
    doc.text(item.label, colX.label + 8, y + 6, { width: colWidth.label });
    doc.text(item.qty, colX.qty, y + 6, { width: colWidth.qty, align: "right" });
    doc.text(item.rate, colX.rate, y + 6, { width: colWidth.rate, align: "right" });
    doc.text(item.amount, colX.amount, y + 6, { width: colWidth.amount - 8, align: "right" });
    y += 22;
    doc.moveTo(left, y).lineTo(left + width, y).lineWidth(0.5).strokeColor(RULE).stroke();
  });

  y += 6;
  deductions.forEach((row) => {
    doc.fillColor(MUTED).font("Helvetica").fontSize(9.5);
    doc.text(row.label, colX.label + 8, y, { width: width * 0.6 });
    doc.text(`- ${row.amount}`, colX.amount, y, { width: colWidth.amount - 8, align: "right" });
    y += 16;
  });

  y += 6;
  doc.moveTo(left, y).lineTo(left + width, y).lineWidth(1.2).strokeColor(ACCENT).stroke();
  y += 8;
  doc.fillColor(ACCENT).font("Helvetica-Bold").fontSize(12);
  doc.text(netLabel.toUpperCase(), colX.label + 8, y, { width: width * 0.6 });
  doc.text(netAmount, colX.amount, y, { width: colWidth.amount - 8, align: "right" });

  doc.y = y + 30;
}

/** Signature boxes + computer-generated-document disclaimer, pinned near the bottom of the page. */
export function drawSignatureFooter(doc: PDFKit.PDFDocument, dalal: DalalLetterheadInfo, counterpartyLabel: string) {
  const left = doc.page.margins.left;
  const width = doc.page.width - left - doc.page.margins.right;
  const footerY = doc.page.height - doc.page.margins.bottom - 70;
  const y = Math.max(doc.y + 20, footerY);

  const boxWidth = width / 2 - 10;
  doc.moveTo(left, y).lineTo(left + boxWidth, y).lineWidth(0.8).strokeColor(RULE).stroke();
  doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(counterpartyLabel, left, y + 4);

  const rightX = left + width - boxWidth;
  doc.moveTo(rightX, y).lineTo(rightX + boxWidth, y).lineWidth(0.8).strokeColor(RULE).stroke();
  doc.fillColor(MUTED).font("Helvetica").fontSize(8).text(`For ${dalal.businessName}, Authorized Signatory`, rightX, y + 4, { width: boxWidth });

  const noteY = doc.page.height - doc.page.margins.bottom - 16;
  doc.fillColor(MUTED).font("Helvetica").fontSize(7.5)
    .text(`Computer generated document · ${dalal.apmcName}`, left, noteY, { width, align: "center" });
}

export function createLetterheadDocument() {
  return new PDFDocument({ margin: PAGE_MARGIN, size: "A4" });
}

export function collectPdfBuffer(doc: PDFKit.PDFDocument): Promise<Buffer> {
  const chunks: Buffer[] = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  return new Promise((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });
}
