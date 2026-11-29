import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { discounts, requireDb } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const validateSchema = z.object({
  code: z.string().trim().min(1, "Discount code is required").max(50),
  subtotal: z.number().min(0),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`discounts:validate:${ip}`, { limit: 30, windowMs: 15 * 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = validateSchema.parse(raw);
    const code = parsed.code.toUpperCase();

    const [discount] = await db
      .select()
      .from(discounts)
      .where(eq(discounts.code, code))
      .limit(1);

    const now = new Date();
    if (
      !discount ||
      !discount.isActive ||
      (discount.startsAt && discount.startsAt > now) ||
      (discount.expiresAt && discount.expiresAt < now) ||
      (discount.maximumUses !== null && discount.currentUses >= discount.maximumUses)
    ) {
      return fail("INVALID_DISCOUNT", "Discount code is invalid or expired.", 400);
    }

    const minPurchase = discount.minimumPurchase ? Number(discount.minimumPurchase) : null;
    if (minPurchase !== null && parsed.subtotal < minPurchase) {
      return fail(
        "DISCOUNT_MINIMUM_NOT_MET",
        `Minimum order of ৳${minPurchase} required for code ${discount.code}.`,
        400,
      );
    }

    const value = Number(discount.value);
    const discountAmount =
      discount.type === "percentage"
        ? Math.round(parsed.subtotal * (Math.min(100, value) / 100))
        : discount.type === "fixed_amount"
          ? Math.min(parsed.subtotal, value)
          : 0;

    return ok({
      discount: {
        code: discount.code,
        type: discount.type,
        value,
        minimumPurchase: minPurchase,
        discountAmount,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
