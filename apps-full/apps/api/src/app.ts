import express from "express";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { prisma } from "./config/prisma.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.middleware.js";
import { securityMiddleware } from "./middlewares/security.middleware.js";
import { v1Routes } from "./routes/v1/index.js";

export const app = express();

// Required for correct client IP detection (rate limiting, secure cookies) behind a
// reverse proxy / load balancer such as Docker + nginx.
app.set("trust proxy", 1);

app.use(securityMiddleware);
app.use(
  express.json({
    limit: "2mb",
    // Preserve the exact raw bytes so the WhatsApp webhook can verify Meta's
    // X-Hub-Signature-256 HMAC, which is computed over the raw request body.
    verify: (req, _res, buf) => {
      (req as express.Request).rawBody = buf;
    }
  })
);
app.use(cookieParser());
if (env.NODE_ENV !== "test") app.use(pinoHttp({ logger }));

app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", service: "digital-apmc-api" });
  } catch {
    res.status(503).json({ status: "error", service: "digital-apmc-api" });
  }
});

app.use("/api/v1", v1Routes);
app.use(notFoundHandler);
app.use(errorHandler);
