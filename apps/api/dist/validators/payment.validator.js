import { z } from "zod";
export const recordPaymentSchema = z.object({
    saleId: z.string().min(1),
    amount: z.coerce.number().positive(),
    paymentType: z.enum(["CASH", "UPI", "BANK_TRANSFER", "CHEQUE", "ADJUSTMENT"]),
    party: z.enum(["FARMER", "BUYER"]),
    paidAt: z.coerce.date().optional()
});
