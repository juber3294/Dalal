import cors from "cors";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { env } from "../config/env.js";
export const securityMiddleware = [
    helmet(),
    cors({
        origin: env.CORS_ORIGIN.split(",").map((origin) => origin.trim()),
        credentials: true
    }),
    rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 300,
        standardHeaders: true,
        legacyHeaders: false
    })
];
// Stricter limiter for auth endpoints to slow down credential-stuffing/brute-force.
export const authRateLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: true,
    legacyHeaders: false
});
