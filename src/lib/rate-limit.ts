/**
 * Simple sliding-window rate limiter kept in memory.
 * Limitation (documented in ARCHITECTURE.md): on Vercel each server instance has its own
 * memory, so the real limit can be a few times higher under heavy load. The daily LLM
 * spend cap (spend.ts) is stored in Postgres and is the hard safety net for cost.
 */
export interface RateLimiter {
  check(key: string, now?: number): { ok: boolean; retryAfterSec: number };
}

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }): RateLimiter {
  const hits = new Map<string, number[]>();
  return {
    check(key, now = Date.now()) {
      if (hits.size > 10_000) {
        // Forget idle keys so memory can't grow forever.
        for (const [k, times] of hits) if (times[times.length - 1] <= now - windowMs) hits.delete(k);
      }
      const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
      if (recent.length >= limit) {
        hits.set(key, recent);
        return { ok: false, retryAfterSec: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000)) };
      }
      recent.push(now);
      hits.set(key, recent);
      return { ok: true, retryAfterSec: 0 };
    },
  };
}

/** The visitor's IP address as reported by the hosting proxy (Vercel sets x-forwarded-for). */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export function tooManyRequests(retryAfterSec: number): Response {
  return Response.json(
    { error: "rate_limited", message: `Too many requests. Please try again in ${retryAfterSec} seconds.` },
    { status: 429, headers: { "Retry-After": String(retryAfterSec) } },
  );
}
