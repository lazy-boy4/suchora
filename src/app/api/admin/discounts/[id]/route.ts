import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { discounts, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const patchDiscountSchema = z.object({
  isActive: z.boolean().optional(),
  value: z.coerce.number().min(0).optional(),
  maximumUses: z.coerce.number().int().min(1).nullable().optional(),
  minimumPurchase: z.coerce.number().min(0).nullable().optional(),
  expiresAt: z.string().nullable().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = patchDiscountSchema.parse(raw);

    const [updated] = await db
      .update(discounts)
      .set({
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.value !== undefined ? { value: parsed.value.toFixed(2) } : {}),
        ...(parsed.maximumUses !== undefined ? { maximumUses: parsed.maximumUses } : {}),
        ...(parsed.minimumPurchase !== undefined
          ? {
              minimumPurchase:
                parsed.minimumPurchase !== null ? parsed.minimumPurchase.toFixed(2) : null,
            }
          : {}),
        ...(parsed.expiresAt !== undefined
          ? { expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(discounts.id, id))
      .returning();

    if (!updated) {
      return fail("NOT_FOUND", "Discount not found.", 404);
    }

    return ok({ discount: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return PATCH(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const deleted = await db
      .delete(discounts)
      .where(eq(discounts.id, id))
      .returning({ id: discounts.id });

    if (deleted.length === 0) {
      return fail("NOT_FOUND", "Discount not found.", 404);
    }

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
