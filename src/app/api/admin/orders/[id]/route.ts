import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { orderEvents, orderItems, orders, requireDb } from "@/db";
import { fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const [orderRow] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id))
      .limit(1);

    if (!orderRow) {
      return fail("NOT_FOUND", "Order not found.", 404);
    }

    const [items, events] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, orderRow.id)),
      db
        .select()
        .from(orderEvents)
        .where(eq(orderEvents.orderId, orderRow.id))
        .orderBy(desc(orderEvents.createdAt)),
    ]);

    const addr = orderRow.shippingAddress ?? {};

    return ok({
      order: {
        id: orderRow.id,
        orderNumber: orderRow.orderNumber,
        status: orderRow.status,
        paymentStatus: orderRow.paymentStatus,
        createdAt: orderRow.createdAt.toISOString(),
        updatedAt: orderRow.updatedAt.toISOString(),
        customer: {
          name: [addr.firstName, addr.lastName].filter(Boolean).join(" ") || orderRow.customerEmail,
          email: orderRow.customerEmail,
          phone: orderRow.customerPhone ?? addr.phone ?? "",
        },
        shipping: {
          address: [addr.address, addr.apartment].filter(Boolean).join(", "),
          city: addr.city ?? "",
          state: addr.state ?? "",
          zip: addr.zipCode ?? "",
          country: addr.country ?? "Bangladesh",
          method: orderRow.shippingMethod ?? "Standard Delivery",
          provider: orderRow.deliveryProvider ?? null,
          trackingNumber: orderRow.trackingNumber ?? null,
        },
        payment: {
          method: orderRow.paymentMethod,
          status: orderRow.paymentStatus,
        },
        items: items.map((item) => ({
          id: item.id,
          name: item.productName,
          variant: item.variantName ?? "",
          price: Number(item.unitPrice),
          quantity: item.quantity,
          image: item.imageUrl ?? "/images/product-essence.jpg",
        })),
        subtotal: Number(orderRow.subtotal),
        shipping_cost: Number(orderRow.shippingCost),
        tax: Number(orderRow.taxAmount),
        discount: Number(orderRow.discountAmount),
        total: Number(orderRow.total),
        internalNotes: orderRow.internalNotes ?? "",
        timeline: events.map((ev) => ({
          id: ev.id,
          event: ev.description ?? ev.eventType,
          date: ev.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
