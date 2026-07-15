import { prisma } from "../config/prisma.js";

export const marketRateService = {
  list() {
    return prisma.marketRate.findMany({
      include: { product: true },
      orderBy: { date: "desc" },
      take: 100
    });
  },

  upsert(data: {
    productId: string;
    minPrice: number;
    maxPrice: number;
    averagePrice: number;
    demandLevel: "LOW" | "MEDIUM" | "HIGH";
    arrivalQuantity: number;
    date: Date;
  }) {
    return prisma.marketRate.upsert({
      where: {
        productId_date: {
          productId: data.productId,
          date: data.date
        }
      },
      update: data,
      create: data
    });
  }
};
