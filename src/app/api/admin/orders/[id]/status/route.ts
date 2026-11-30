import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { orderEvents, orders, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";

const statusBodySchema = z.object({
  status: z.enum([
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
  paymentStatus: z
    .enum(["pending", "paid", "failed", "refunded", "partially_refunded"])
    .optional(),
  trackingNumber: z.string().trim().max(100).optional(),
  deliveryProvider: z.string().trim().max(50).optional(),
});

async function handleStatusUpdate(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = statusBodySchema.parse(raw);

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, id))
        .limit(1);

      if (!existing) return null;

      const [row] = await tx
        .update(orders)
        .set({
          status: parsed.status,
          ...(parsed.paymentStatus
            ? { paymentStatus: parsed.paymentStatus }
            : {}),
          ...(parsed.trackingNumber !== undefined
            ? { trackingNumber: parsed.trackingNumber || null }
            : {}),
          ...(parsed.deliveryProvider !== undefined
            ? { deliveryProvider: parsed.deliveryProvider || null }
            : {}),
          ...(parsed.status === "shipped" && !existing.shippedAt
            ? { shippedAt: new Date() }
            : {}),
          ...(parsed.status === "delivered" && !existing.deliveredAt
            ? { deliveredAt: new Date() }
            : {}),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, id))
        .returning();

      await tx.insert(orderEvents).values({
        orderId: id,
        eventType: "status_changed",
        description: `Status updated to ${parsed.status}`,
        metadata: { from: existing.status, to: parsed.status },
        createdBy: user.id,
      });

      return row;
    });

    if (!updated) {
      return fail("NOT_FOUND", "Order not found.", 404);
    }

    if (parsed.status === "shipped" || parsed.status === "delivered") {
      await sendTransactionalEmail({
        to: updated.customerEmail,
        subject: `Suchora Order ${updated.orderNumber} — ${parsed.status}`,
        text: `Your order ${updated.orderNumber} is now ${parsed.status}.${updated.trackingNumber ? ` Tracking: ${updated.trackingNumber}` : ""}`,
      });
    }

    return ok({ order: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleStatusUpdate(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return handleStatusUpdate(request, context);
}
