import { documentService } from "../services/document.service.js";
export const documentController = {
    async farmerReceipt(req, res) {
        const pdf = await documentService.farmerReceipt(req.user?.dalalId, String(req.params.saleId));
        res.header("Content-Type", "application/pdf");
        res.attachment(`farmer-receipt-${req.params.saleId}.pdf`);
        return res.send(pdf);
    },
    async buyerInvoice(req, res) {
        const pdf = await documentService.buyerInvoice(req.user?.dalalId, String(req.params.saleId));
        res.header("Content-Type", "application/pdf");
        res.attachment(`buyer-invoice-${req.params.saleId}.pdf`);
        return res.send(pdf);
    }
};
