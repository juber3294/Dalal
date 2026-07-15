import { z } from "zod";
export const createQualityAnalysisSchema = z.object({
    productId: z.string().min(1),
    farmerId: z.string().optional(),
    imageUpload: z.string().url(),
    qualityGrade: z.enum(["GRADE_A", "GRADE_B", "GRADE_C"]),
    size: z.enum(["SMALL", "MEDIUM", "LARGE", "MIXED"]),
    damagePercentage: z.coerce.number().min(0).max(100),
    expectedMinPrice: z.coerce.number().min(0),
    expectedMaxPrice: z.coerce.number().min(0),
    confidenceScore: z.coerce.number().min(0).max(100),
    analysisResult: z.record(z.unknown()).default({})
});
