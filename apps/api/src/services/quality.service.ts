import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
import type { Prisma } from "@prisma/client";

export const qualityService = {
  create(data: {
    productId: string;
    farmerId?: string;
    imageUpload: string;
    qualityGrade: "GRADE_A" | "GRADE_B" | "GRADE_C";
    size: "SMALL" | "MEDIUM" | "LARGE" | "MIXED";
    damagePercentage: number;
    expectedMinPrice: number;
    expectedMaxPrice: number;
    confidenceScore: number;
    analysisResult: Record<string, unknown>;
  }) {
    return prisma.qualityAnalysis.create({
      data: { ...data, analysisResult: data.analysisResult as Prisma.InputJsonValue },
      include: { product: true, farmer: { include: { user: { select: safeUserSelect } } } }
    });
  },

  list() {
    return prisma.qualityAnalysis.findMany({
      where: { deletedAt: null },
      include: { product: true, farmer: { include: { user: { select: safeUserSelect } } } },
      orderBy: { createdAt: "desc" },
      take: 100
    });
  }
};
