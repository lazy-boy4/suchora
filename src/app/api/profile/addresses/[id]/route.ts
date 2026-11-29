import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { customerAddresses, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { addressBodySchema } from "@/lib/validations";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = addressBodySchema.partial().parse(raw);

    if (parsed.isDefaultShipping) {
      await db
        .update(customerAddresses)
        .set({ isDefaultShipping: false })
        .where(eq(customerAddresses.userId, user.id));
    }

    const [updated] = await db
      .update(customerAddresses)
      .set({ ...parsed, updatedAt: new Date() })
      .where(and(eq(customerAddresses.id, id), eq(customerAddresses.userId, user.id)))
      .returning();

    if (!updated) {
      return fail("NOT_FOUND", "Address not found.", 404);
    }

    return ok({ address: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const deleted = await db
      .delete(customerAddresses)
      .where(and(eq(customerAddresses.id, id), eq(customerAddresses.userId, user.id)))
      .returning({ id: customerAddresses.id });

    if (deleted.length === 0) {
      return fail("NOT_FOUND", "Address not found.", 404);
    }

    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
