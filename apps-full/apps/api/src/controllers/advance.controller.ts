import { Request, Response } from "express";
import { z } from "zod";
import { advanceService } from "../services/advance.service.js";
import { asyncHandler } from "../utils/async-handler.js";

const createSchema = z.object({
    farmerId: z.string(),
    amount: z.number().positive(),
    note: z.string().optional()
});

export const advanceController = {
    list: asyncHandler(async (req: Request, res: Response) => {
        const { farmerId } = req.query;
        const advances = await advanceService.list(req.user?.dalalId, farmerId as string | undefined);
        res.json({ success: true, data: advances });
    }),

    create: asyncHandler(async (req: Request, res: Response) => {
        const data = createSchema.parse(req.body);
        const advance = await advanceService.create(req.user?.dalalId, data);
        res.status(201).json({ success: true, data: advance });
    }),

    markSettled: asyncHandler(async (req: Request, res: Response) => {
        const advance = await advanceService.markSettled(req.params.id as string, req.user?.dalalId as string);
        res.json({ success: true, data: advance });
    })
};
