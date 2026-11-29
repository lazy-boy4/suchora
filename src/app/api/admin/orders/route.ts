import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { orderItems, orders, requireDb } from "@/db";
import { buildMeta, handleApiError, ok, parsePagination } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const sp = request.nextUrl.searchParams;
    const { page, perPage, offset } = parsePagination(sp, 25);
    const search = sp.get("search")?.trim();
    const status = sp.get("status")?.trim();

    const conditions = [];
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(ilike(orders.orderNumber, pattern), ilike(orders.customerEmail, pattern))!,
      );
    }
    if (
      status &&
      ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "refunded"].includes(
        status,
      )
    ) {
      conditions.push(
        eq(
          orders.status,
          status as
            | "pending"
            | "confirmed"
            | "processing"
            | "shipped"
            | "delivered"
            | "cancelled"
            | "refunded",
        ),
      );
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(orders)
      .where(whereClause);

    const rows = await db
      .select()
      .from(orders)
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(perPage)
      .offset(offset);

    const ids = rows.map((r) => r.id);
    const countsMap = new Map<string, number>();
    if (ids.length > 0) {
      const itemCounts = await db
        .select({
          orderId: orderItems.orderId,
          qty: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`,
        })
        .from(orderItems)
        .where(inArray(orderItems.orderId, ids))
        .groupBy(orderItems.orderId);
      for (const ic of itemCounts) countsMap.set(ic.orderId, ic.qty);
    }

    return ok(
      {
        orders: rows.map((row) => ({
          id: row.id,
          orderNumber: row.orderNumber,
          customer: {
            name:
              [row.shippingAddress?.firstName, row.shippingAddress?.lastName]
                .filter(Boolean)
                .join(" ") || row.customerEmail,
            email: row.customerEmail,
          },
          items: countsMap.get(row.id) ?? 0,
          total: Number(row.total),
          status: row.status,
          payment: row.paymentStatus,
          date: row.createdAt.toISOString(),
        })),
      },
      buildMeta(page, perPage, total),
    );
  } catch (error) {
    return handleApiError(error);
  }
}
