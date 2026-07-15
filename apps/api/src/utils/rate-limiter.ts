/**
 * In-memory sliding-window rate limiter — no Redis is provisioned in this codebase. Fine for a
 * single-instance deployment; if the API ever scales horizontally this must move to a shared
 * store (Redis) since each instance would otherwise keep its own independent counters.
 */
const hits = new Map<string, number[]>();

export function checkRateLimit(key: string, maxHits: number, windowMs: number): boolean {
  const now = Date.now();
  const windowStart = now - windowMs;
  const existing = (hits.get(key) ?? []).filter((timestamp) => timestamp > windowStart);

  if (existing.length >= maxHits) {
    hits.set(key, existing);
    return false;
  }

  existing.push(now);
  hits.set(key, existing);
  return true;
}
