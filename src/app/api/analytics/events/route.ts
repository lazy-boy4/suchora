import { NextRequest } from "next/server";
import { z } from "zod";
import { analyticsEvents, getDb } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { getSessionUser } from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const eventSchema = z.object({
  eventType: z.enum(["page_view", "product_view", "add_to_cart", "purchase"]),
  sessionId: z.string().max(100).optional(),
  page: z.string().max(500).optional(),
  source: z.string().max(255).optional(),
  device: z.string().max(100).optional(),
  country: z.string().max(100).optional(),
  city: z.string().max(100).optional(),
  productId: z.string().uuid().optional(),
  orderId: z.string().uuid().optional(),
  metadata: z.record(z.unknown()).optional(),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`analytics:events:${ip}`, { limit: 120, windowMs: 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = eventSchema.parse(raw);
    const db = getDb();
    if (!db) {
      return ok({ recorded: false });
    }

    const user = await getSessionUser(request);
    await db.insert(analyticsEvents).values({
      eventType: parsed.eventType,
      sessionId: parsed.sessionId ?? null,
      userId: user?.id ?? null,
      page: parsed.page ?? null,
      source: parsed.source ?? null,
      device: parsed.device ?? null,
      country: parsed.country ?? null,
      city: parsed.city ?? null,
      productId: parsed.productId ?? null,
      orderId: parsed.orderId ?? null,
      metadata: parsed.metadata ?? null,
    });

    return ok({ recorded: true }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
