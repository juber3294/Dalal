import { prisma } from "../config/prisma.js";
import { ApiError } from "../utils/api-error.js";
import { safeUserSelect } from "../utils/safe-select.js";

export const buyerService = {
  list(dalalId?: string) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.buyerProfile.findMany({
      where: { dalalId, deletedAt: null },
      include: { user: { select: safeUserSelect } },
      orderBy: { updatedAt: "desc" },
      take: 100
    });
  },

  create(
    dalalId: string | undefined,
    data: { name: string; mobile: string; businessName: string; businessType: "HOTEL" | "RESTAURANT" | "RETAIL_SHOP" | "WHOLESALER" | "TRADER"; GSTNumber?: string; address?: string }
  ) {
    if (!dalalId) throw new ApiError(400, "Dalal context required", "DALAL_CONTEXT_REQUIRED");
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: data.name,
          mobile: data.mobile,
          password: "",
          role: "BUYER"
        }
      });

      return tx.buyerProfile.create({
        data: {
          userId: user.id,
          dalalId,
          businessName: data.businessName,
          businessType: data.businessType,
          GSTNumber: data.GSTNumber,
          address: data.address
        },
        include: { user: { select: safeUserSelect } }
      });
    });
  }
};
