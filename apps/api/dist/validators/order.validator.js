import { z } from "zod";
export const createOrderSchema = z.object({
    buyerId: z.string().min(1),
    dalalId: z.string().optional(),
    deliverySlot: z.string().optional(),
    deliveryAddress: z.string().optional(),
    items: z.array(z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().positive(),
        expectedRate: z.coerce.number().min(0)
    })).min(1)
});
export const updateOrderStatusSchema = z.object({
    status: z.enum(["CREATED", "ACCEPTED", "PROCESSING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"])
});
