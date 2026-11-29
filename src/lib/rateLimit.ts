import type { NextResponse } from "next/server";
import { fail, type ApiEnvelope } from "@/lib/api";

interface Bucket {
  count: number;
  resetAt: number;
}

export interface RateLimitOptions {
  limit: number;
  windowMs: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSec: number;
}

// shortcut: in-memory fixed-window store per Node/Bun instance; upgrade to Redis/Upstash for multi-region deployments.
const buckets = new Map<string, Bucket>();
let lastSweepAt = 0;

function sweepExpired(now: number): void {
  if (now - lastSweepAt < 60_000) return;
  lastSweepAt = now;
  for (const [key, bucket] of buckets.entries()) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }
}

export function checkRateLimit(
  key: string,
  options: RateLimitOptions,
  now = Date.now(),
): RateLimitResult {
  sweepExpired(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const resetAt = now + options.windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      remaining: Math.max(0, options.limit - 1),
      resetAt,
      retryAfterSec: Math.ceil(options.windowMs / 1000),
    };
  }

  existing.count += 1;
  const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
  if (existing.count > options.limit) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: existing.resetAt,
      retryAfterSec,
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.limit - existing.count),
    resetAt: existing.resetAt,
    retryAfterSec,
  };
}

export function rateLimitExceededResponse(
  retryAfterSec: number,
): NextResponse<ApiEnvelope<never>> {
  const res = fail(
    "RATE_LIMIT_EXCEEDED",
    "Too many requests. Please wait and try again.",
    429,
  );
  res.headers.set("Retry-After", String(retryAfterSec));
  return res;
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
