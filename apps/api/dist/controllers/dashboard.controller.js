import { dashboardService } from "../services/dashboard.service.js";
import { ok } from "../utils/response.js";
export const dashboardController = {
    async summary(req, res) {
        return ok(res, await dashboardService.summary(req.user?.dalalId, req.user?.role), "Dashboard summary fetched");
    }
};
