import { reportService } from "../services/report.service.js";
import { ok } from "../utils/response.js";
export const reportController = {
    async dailySales(req, res) {
        return ok(res, await reportService.dailySales(req.user?.dalalId, req.query), "Daily sales report fetched");
    },
    async dailySalesCsv(req, res) {
        const rows = await reportService.dailySales(req.user?.dalalId, req.query);
        res.header("Content-Type", "text/csv");
        res.attachment("daily-sales-report.csv");
        return res.send(reportService.toCsv(rows));
    }
};
