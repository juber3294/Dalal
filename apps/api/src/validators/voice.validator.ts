import { z } from "zod";

export const parseVoiceCommandSchema = z.object({
  rawText: z.string().min(1),
  audioUrl: z.string().url().optional(),
  clientMutationId: z.string().optional()
});

export const confirmVoiceCommandSchema = z.object({
  farmerId: z.string().optional(),
  productId: z.string().optional(),
  quality: z.enum(["GRADE_A", "GRADE_B", "GRADE_C"]).default("GRADE_A"),
  arrivalTime: z.coerce.date().optional()
});
