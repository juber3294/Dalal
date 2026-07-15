import { dashboardRepository } from "../repositories/dashboard.repository.js";
import { Roles, type RoleName } from "../types/domain.js";
import { ApiError } from "../utils/api-error.js";

export const dashboardService = {
  summary(dalalId?: string, role?: RoleName) {
    if (role === Roles.SUPER_ADMIN || role === Roles.APMC_ADMIN) return dashboardRepository.adminSummary();
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return dashboardRepository.dalalSummary(dalalId);
  }
};
