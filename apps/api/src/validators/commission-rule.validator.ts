import { z } from "zod";

export const createCommissionRuleSchema = z
  .object({
    farmerId: z.string().min(1).optional(),
    productId: z.string().min(1).optional(),
    commissionType: z.enum(["PERCENTAGE", "FIXED"]),
    percentage: z.coerce.number().min(0).max(100).optional(),
    fixedAmount: z.coerce.number().min(0).optional()
  })
  .refine((data) => data.farmerId || data.productId, {
    message: "At least one of farmerId or productId is required"
  })
  .refine((data) => data.commissionType !== "PERCENTAGE" || data.percentage !== undefined, {
    message: "percentage is required when commissionType is PERCENTAGE"
  })
  .refine((data) => data.commissionType !== "FIXED" || data.fixedAmount !== undefined, {
    message: "fixedAmount is required when commissionType is FIXED"
  });
