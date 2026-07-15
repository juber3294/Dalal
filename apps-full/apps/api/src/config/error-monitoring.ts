import { env } from "./env.js";

// No-op unless SENTRY_DSN is configured, so this stays entirely optional for local/dev use and
// only reports to Sentry once a real production DSN is set (see .env.example).
let captureException: (error: unknown) => void = () => {};

if (env.SENTRY_DSN) {
  const Sentry = await import("@sentry/node");
  Sentry.init({ dsn: env.SENTRY_DSN, environment: env.NODE_ENV, tracesSampleRate: 0.1 });
  captureException = (error: unknown) => Sentry.captureException(error);
}

export { captureException };
