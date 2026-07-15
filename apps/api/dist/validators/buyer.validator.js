import { z } from "zod";
export const createBuyerSchema = z.object({
    name: z.string().min(2),
    mobile: z.string().min(10).max(15),
    businessName: z.string().min(2),
    businessType: z.enum(["HOTEL", "RESTAURANT", "RETAIL_SHOP", "WHOLESALER", "TRADER"]),
    GSTNumber: z.string().optional(),
    address: z.string().optional()
});
