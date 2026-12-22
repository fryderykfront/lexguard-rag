import { NextResponse } from "next/server";

export interface RateLimitConfig {
  /** Maximum requests allowed within the window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export const RATE_LIMIT_PRESETS = {
  chat: { limit: 20, windowMs: 60_000 },
  audit: { limit: 5, windowMs: 60_000 },
  upload: { limit: 10, windowMs: 60_000 },
  risk: { limit: 10, windowMs: 60_000 },
} as const satisfies Record<string, RateLimitConfig>;

// In-memory sliding-window store per serverless instance.
// For multi-region/high-scale production deployments, back this with Upstash Redis.
const bucketStore = new Map<string, number[]>();

export function getClientIdentifier(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous";
}

export function checkRateLimit(
  key: string,
  config: RateLimitConfig,
  now = Date.now()
): RateLimitResult {
  const windowStart = now - config.windowMs;
  const timestamps = (bucketStore.get(key) ?? []).filter(
    (ts) => ts > windowStart
  );

  if (timestamps.length >= config.limit) {
    const oldest = timestamps[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + config.windowMs - now);
    bucketStore.set(key, timestamps);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  timestamps.push(now);
  bucketStore.set(key, timestamps);

  // Opportunistic cleanup to keep memory bounded
  if (bucketStore.size > 2000) {
    for (const [k, list] of bucketStore.entries()) {
      if (list.every((ts) => ts <= windowStart)) {
        bucketStore.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, config.limit - timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function resetRateLimitStore() {
  bucketStore.clear();
}

export function enforceRateLimit(
  req: Request,
  routeKey: keyof typeof RATE_LIMIT_PRESETS
): NextResponse | null {
  if (process.env.DISABLE_RATE_LIMIT === "true") return null;

  const clientId = getClientIdentifier(req);
  const preset = RATE_LIMIT_PRESETS[routeKey];
  const result = checkRateLimit(`${routeKey}:${clientId}`, preset);

  if (!result.allowed) {
    return NextResponse.json(
      {
        error: `Rate limit exceeded for ${routeKey}. Please retry in ${result.retryAfterSeconds}s.`,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(result.retryAfterSeconds),
          "X-RateLimit-Remaining": "0",
        },
      }
    );
  }

  return null;
}
