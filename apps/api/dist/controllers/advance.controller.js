import { z } from "zod";
import { advanceService } from "../services/advance.service.js";
import { asyncHandler } from "../utils/async-handler.js";
const createSchema = z.object({
    farmerId: z.string(),
    amount: z.number().positive(),
    note: z.string().optional()
});
export const advanceController = {
    list: asyncHandler(async (req, res) => {
        const { farmerId } = req.query;
        const advances = await advanceService.list(req.user?.dalalId, farmerId);
        res.json({ success: true, data: advances });
    }),
    create: asyncHandler(async (req, res) => {
        const data = createSchema.parse(req.body);
        const advance = await advanceService.create(req.user?.dalalId, data);
        res.status(201).json({ success: true, data: advance });
    }),
    markSettled: asyncHandler(async (req, res) => {
        const advance = await advanceService.markSettled(req.params.id, req.user?.dalalId);
        res.json({ success: true, data: advance });
    })
};
