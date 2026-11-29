import { NextRequest } from "next/server";
import { newsletterSubscribers, requireDb } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";
import { newsletterSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`newsletter:${ip}`, { limit: 15, windowMs: 15 * 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const { email } = newsletterSchema.parse(raw);
    const normalized = email.toLowerCase();

    await db
      .insert(newsletterSubscribers)
      .values({ email: normalized, subscribed: true })
      .onConflictDoUpdate({
        target: newsletterSubscribers.email,
        set: { subscribed: true },
      });

    return ok({ subscribed: true }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
