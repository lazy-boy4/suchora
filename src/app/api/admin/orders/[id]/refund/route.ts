import { and, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { orderEvents, orders, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const refundSchema = z.object({
  reason: z.string().trim().max(500).optional(),
  partial: z.boolean().optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
    ]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => ({}));
    const parsed = refundSchema.parse(raw ?? {});

    const result = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (!existing) {
        return { error: fail("NOT_FOUND", "Order not found.", 404) };
      }
      if (
        existing.status === "refunded" ||
        existing.status === "cancelled" ||
        existing.paymentStatus === "refunded"
      ) {
        return {
          error: fail(
            "INVALID_ORDER_STATE",
            "Order is already refunded or cancelled.",
            409
          ),
        };
      }
      if (
        existing.paymentStatus === "pending" ||
        existing.paymentStatus === "failed"
      ) {
        return {
          error: fail(
            "ORDER_NOT_PAID",
            "Only paid or partially refunded orders can be refunded.",
            409
          ),
        };
      }

      const [row] = await tx
        .update(orders)
        .set({
          status: parsed.partial ? existing.status : "refunded",
          paymentStatus: parsed.partial ? "partially_refunded" : "refunded",
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(orders.id, id),
            eq(orders.status, existing.status),
            eq(orders.paymentStatus, existing.paymentStatus)
          )
        )
        .returning();

      if (!row) {
        return {
          error: fail(
            "CONFLICT",
            "Order status changed concurrently. Please refresh.",
            409
          ),
        };
      }

      await tx.insert(orderEvents).values({
        orderId: id,
        eventType: "refunded",
        description: parsed.reason
          ? `Refunded: ${parsed.reason}`
          : "Order refunded",
        createdBy: user.id,
      });

      return { order: row };
    });

    if ("error" in result && result.error) {
      return result.error;
    }

    return ok({ order: result.order });
  } catch (error) {
    return handleApiError(error);
  }
}
