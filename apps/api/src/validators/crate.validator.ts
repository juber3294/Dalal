import { z } from "zod";

export const recordCrateTransactionSchema = z
  .object({
    farmerId: z.string().min(1).optional(),
    buyerId: z.string().min(1).optional(),
    direction: z.enum(["ISSUED_TO_FARMER", "RETURNED_BY_FARMER", "ISSUED_TO_BUYER", "RETURNED_BY_BUYER"]),
    quantity: z.coerce.number().int().positive(),
    note: z.string().optional()
  })
  .refine((value) => Boolean(value.farmerId) !== Boolean(value.buyerId), {
    message: "Exactly one of farmerId or buyerId is required"
  })
  .refine((value) => (value.direction.endsWith("FARMER") ? Boolean(value.farmerId) : Boolean(value.buyerId)), {
    message: "direction and the supplied party (farmerId/buyerId) must match"
  });
