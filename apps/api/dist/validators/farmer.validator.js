import { z } from "zod";
export const createFarmerSchema = z.object({
    name: z.string().min(2),
    mobile: z.string().min(10).max(15),
    village: z.string().min(2),
    address: z.string().optional(),
    bankName: z.string().optional(),
    accountNumber: z.string().optional(),
    upiId: z.string().optional()
});
