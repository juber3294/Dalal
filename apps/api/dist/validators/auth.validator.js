import { z } from "zod";
export const loginSchema = z.object({
    mobile: z.string().min(10).max(15),
    password: z.string().min(8)
});
// Only self-service roles may sign up through the public endpoint.
// SUPER_ADMIN, APMC_ADMIN, and STAFF accounts must be provisioned by an
// authenticated admin/dalal, never via open registration.
export const registerSchema = z.discriminatedUnion("role", [
    z.object({
        role: z.literal("DALAL"),
        name: z.string().min(2),
        mobile: z.string().min(10).max(15),
        email: z.string().email().optional(),
        password: z.string().min(8),
        businessName: z.string().min(2),
        licenseNumber: z.string().min(2),
        apmcName: z.string().min(2),
        city: z.string().min(2),
        commissionPercentage: z.coerce.number().min(0).max(100).default(5)
    }),
    z.object({
        role: z.literal("FARMER"),
        name: z.string().min(2),
        mobile: z.string().min(10).max(15),
        email: z.string().email().optional(),
        password: z.string().min(8),
        village: z.string().min(2),
        address: z.string().optional()
    }),
    z.object({
        role: z.literal("BUYER"),
        name: z.string().min(2),
        mobile: z.string().min(10).max(15),
        email: z.string().email().optional(),
        password: z.string().min(8),
        businessName: z.string().min(2),
        businessType: z.enum(["HOTEL", "RESTAURANT", "RETAIL_SHOP", "WHOLESALER", "TRADER"]),
        address: z.string().optional()
    })
]);
export const forgotPasswordSchema = z.object({
    mobile: z.string().min(10).max(15).optional(),
    email: z.string().email().optional()
}).refine((value) => value.mobile || value.email, {
    message: "Mobile or email is required"
});
