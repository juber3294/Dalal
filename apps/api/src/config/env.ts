import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("30d"),
  CORS_ORIGIN: z.string().default("http://localhost:5173"),
  WHATSAPP_VERIFY_TOKEN: z.string().default("local-verify-token"),
  WHATSAPP_APP_SECRET: z.string().min(20),
  META_WHATSAPP_API_URL: z.string().default("https://graph.facebook.com/v20.0"),
  // This API's own publicly-reachable base URL — used only to build absolute links sent inside
  // WhatsApp messages (e.g. the signed ledger PDF link), since a relative path is meaningless
  // outside the web app's own frontend context.
  API_PUBLIC_URL: z.string().default("http://localhost:4000"),
  SENTRY_DSN: z.string().optional(),
  LOG_LEVEL: z.string().default("info")
});

export const env = envSchema.parse(process.env);
