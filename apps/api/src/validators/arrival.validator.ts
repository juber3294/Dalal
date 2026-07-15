import { z } from "zod";

export const createArrivalSchema = z.object({
  farmerId: z.string().min(1),
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unit: z.enum(["KG", "BAG", "CRATE", "PIECE", "MANN"]).default("KG"),
  quality: z.enum(["GRADE_A", "GRADE_B", "GRADE_C"]),
  vehicleNumber: z.string().optional(),
  driverName: z.string().optional(),
  driverMobile: z.string().optional(),
  expectedPrice: z.coerce.number().positive().optional(),
  photoUrl: z.string().url().optional(),
  notes: z.string().optional(),
  arrivalTime: z.coerce.date(),
  clientMutationId: z.string().optional()
});

export const updateArrivalStatusSchema = z.object({
  status: z.enum(["PENDING", "READY_FOR_SALE", "SOLD", "CANCELLED"])
});
