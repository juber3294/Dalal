import { z } from "zod";

export const createSaleSchema = z.object({
  arrivalId: z.string().min(1),
  buyerId: z.string().min(1),
  // Billed quantity in canonical KG, for this split of the arrival.
  quantity: z.coerce.number().positive(),
  sellingRate: z.coerce.number().positive(),
  rateUnit: z.enum(["KG", "MANN"]).default("KG"),
  containerCount: z.coerce.number().int().min(0).default(0),
  tareWeightPerContainerKg: z.coerce.number().min(0).default(0),
  wastagePercent: z.coerce.number().min(0).max(100).default(0),
  commissionRate: z.coerce.number().min(0).max(100),
  expenses: z.array(
    z.object({
      label: z.string().min(1),
      amount: z.coerce.number().min(0)
    })
  ).default([]),
  clientMutationId: z.string().optional()
});
