import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { orderEvents, orders, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const noteSchema = z.object({
  note: z.string().trim().min(1, "Note cannot be empty").max(2000),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const { note } = noteSchema.parse(raw);

    const [existing] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    if (!existing) {
      return fail("NOT_FOUND", "Order not found.", 404);
    }

    await db.transaction(async (tx) => {
      await tx
        .update(orders)
        .set({ internalNotes: note, updatedAt: new Date() })
        .where(eq(orders.id, id));

      await tx.insert(orderEvents).values({
        orderId: id,
        eventType: "note_added",
        description: note,
        createdBy: user.id,
      });
    });

    return ok({ added: true }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
