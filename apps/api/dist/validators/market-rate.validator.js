import { z } from "zod";
export const upsertMarketRateSchema = z.object({
    productId: z.string().min(1),
    minPrice: z.coerce.number().min(0),
    maxPrice: z.coerce.number().min(0),
    averagePrice: z.coerce.number().min(0),
    demandLevel: z.enum(["LOW", "MEDIUM", "HIGH"]),
    arrivalQuantity: z.coerce.number().min(0),
    date: z.coerce.date()
});
