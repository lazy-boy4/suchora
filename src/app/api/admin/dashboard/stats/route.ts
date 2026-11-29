import { desc, eq, ne, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { orders, products, requireDb, userRoles } from "@/db";
import { handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();

    const [[revRow], [ordRow], [prodRow], [custRow], recentRows] = await Promise.all([
      db
        .select({
          totalRevenue: sql<string>`coalesce(sum(${orders.total}), '0')`,
        })
        .from(orders)
        .where(ne(orders.status, "cancelled")),
      db.select({ count: sql<number>`count(*)::int` }).from(orders),
      db.select({ count: sql<number>`count(*)::int` }).from(products),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(userRoles)
        .where(eq(userRoles.role, "customer")),
      db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          customerEmail: orders.customerEmail,
          shippingAddress: orders.shippingAddress,
          total: orders.total,
          status: orders.status,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .orderBy(desc(orders.createdAt))
        .limit(5),
    ]);

    return ok({
      stats: {
        totalRevenue: Number(revRow?.totalRevenue ?? 0),
        totalOrders: ordRow?.count ?? 0,
        totalProducts: prodRow?.count ?? 0,
        totalCustomers: custRow?.count ?? 0,
      },
      recentOrders: recentRows.map((row) => ({
        id: row.id,
        orderNumber: row.orderNumber,
        customer:
          [row.shippingAddress?.firstName, row.shippingAddress?.lastName]
            .filter(Boolean)
            .join(" ") || row.customerEmail,
        total: Number(row.total),
        status: row.status,
        date: row.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
