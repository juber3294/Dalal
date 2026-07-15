import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";
import { env } from "../config/env.js";
import { captureException } from "../config/error-monitoring.js";
import { logger } from "../config/logger.js";
import { fail } from "../utils/response.js";

export function notFoundHandler(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.path}`, "ROUTE_NOT_FOUND"));
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    return res.status(422).json(fail("Invalid request payload", [error.flatten()]));
  }

  if (error instanceof ApiError) {
    return res.status(error.statusCode).json(fail(error.message, [{ code: error.code, details: error.details }]));
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const fields = (error.meta?.target as string[] | undefined)?.join(", ") ?? "field";
    return res.status(409).json(fail(`A record with this ${fields} already exists`, [{ code: "DUPLICATE_ENTRY" }]));
  }

  captureException(error);
  logger.error({ err: error }, "Unhandled request error");
  const message = error instanceof Error ? error.message : "Unexpected server error";
  return res.status(500).json(fail(env.NODE_ENV === "production" ? "Unexpected server error" : message));
}
