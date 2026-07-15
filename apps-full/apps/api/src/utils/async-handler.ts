import type { NextFunction, Request, Response } from "express";
import { logger } from "../config/logger.js";

export const asyncHandler =
  (handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>) =>
    (req: Request, res: Response, next: NextFunction) => {
      Promise.resolve(handler(req, res, next)).catch((err) => {
        logger.error({ err }, "Async handler error");
        next(err);
      });
    };
