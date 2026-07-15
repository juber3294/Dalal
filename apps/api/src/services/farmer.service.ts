import { farmerRepository } from "../repositories/farmer.repository.js";
import { ApiError } from "../utils/api-error.js";

export const farmerService = {
  list(dalalId?: string, filters?: { search?: string; village?: string }) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return farmerRepository.listByDalal(dalalId, filters);
  },

  create(dalalId: string | undefined, data: Parameters<typeof farmerRepository.create>[1]) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return farmerRepository.create(dalalId, data);
  },

  async profile(id: string, dalalId?: string) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    const farmer = await farmerRepository.profile(id, dalalId);
    if (!farmer) throw new ApiError(404, "Farmer not found", "FARMER_NOT_FOUND");
    return farmer;
  }
};
