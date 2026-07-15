import { safeUserSelect } from "../utils/safe-select.js";
import { prisma } from "../config/prisma.js";
export const qualityService = {
    create(data) {
        return prisma.qualityAnalysis.create({
            data: { ...data, analysisResult: data.analysisResult },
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
