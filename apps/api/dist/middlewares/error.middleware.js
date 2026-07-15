import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { ApiError } from "../utils/api-error.js";
import { env } from "../config/env.js";
import { captureException } from "../config/error-monitoring.js";
import { logger } from "../config/logger.js";
import { fail } from "../utils/response.js";
export function notFoundHandler(req, _res, next) {
    next(new ApiError(404, `Route not found: ${req.method} ${req.path}`, "ROUTE_NOT_FOUND"));
}
export function errorHandler(error, _req, res, _next) {
    if (error instanceof ZodError) {
        return res.status(422).json(fail("Invalid request payload", [error.flatten()]));
    }
    if (error instanceof ApiError) {
        return res.status(error.statusCode).json(fail(error.message, [{ code: error.code, details: error.details }]));
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const fields = error.meta?.target?.join(", ") ?? "field";
        return res.status(409).json(fail(`A record with this ${fields} already exists`, [{ code: "DUPLICATE_ENTRY" }]));
    }
    captureException(error);
    logger.error({ err: error }, "Unhandled request error");
    const message = error instanceof Error ? error.message : "Unexpected server error";
    return res.status(500).json(fail(env.NODE_ENV === "production" ? "Unexpected server error" : message));
}
