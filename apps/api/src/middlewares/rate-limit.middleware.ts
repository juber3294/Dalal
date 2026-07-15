/**
 * Rate limiting middleware — applied per-route.
 * Sensitive endpoints (auth, voice) are locked tighter than general API routes.
 */
import rateLimit from "express-rate-limit";

type RateLimitOptions = {
    windowMs?: number;
    max: number;
    message: string;
};

function makeRateLimiter({ windowMs = 15 * 60 * 1000, max, message }: RateLimitOptions) {
    return rateLimit({
        windowMs,
        max,
        standardHeaders: true,  // Return rate limit info in `RateLimit-*` headers
        legacyHeaders: false,   // Disable `X-RateLimit-*` headers
        message: { success: false, message, code: "RATE_LIMIT_EXCEEDED" }
    });
}

/** Auth endpoints — 10 attempts per 15 minutes per IP */
export const authRateLimit = makeRateLimiter({
    max: 10,
    message: "Too many authentication attempts. Please wait 15 minutes."
});

/** Voice/AI endpoints — 60 requests per minute per IP */
export const voiceRateLimit = makeRateLimiter({
    windowMs: 60 * 1000,
    max: 60,
    message: "Too many voice requests. Please slow down."
});

/** General API — 300 requests per minute per IP (fallback global limiter) */
export const apiRateLimit = makeRateLimiter({
    windowMs: 60 * 1000,
    max: 300,
    message: "Too many requests. Please slow down."
});
