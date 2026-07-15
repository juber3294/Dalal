import { logger } from "../config/logger.js";
export const asyncHandler = (handler) => (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch((err) => {
        logger.error({ err }, "Async handler error");
        next(err);
    });
};
