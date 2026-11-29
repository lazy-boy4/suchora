import { gte, ne, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { analyticsEvents, orderItems, orders, requireDb, userRoles } from "@/db";
import { handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

function getRangeCutoff(range: string): Date {
  const now = Date.now();
  switch (range) {
    case "7d":
      return new Date(now - 7 * 86_400_000);
    case "30d":
      return new Date(now - 30 * 86_400_000);
    case "3m":
      return new Date(now - 90 * 86_400_000);
    case "6m":
      return new Date(now - 180 * 86_400_000);
    default:
      return new Date(now - 365 * 86_400_000);
  }
}

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const range = request.nextUrl.searchParams.get("range") ?? "12m";
    const cutoff = getRangeCutoff(range);

    const [orderRows, itemRows, eventRows, [custCount]] = await Promise.all([
      db
        .select({
          total: orders.total,
          status: orders.status,
          createdAt: orders.createdAt,
        })
        .from(orders)
        .where(gte(orders.createdAt, cutoff)),
      db
        .select({
          productName: orderItems.productName,
          quantity: orderItems.quantity,
          totalPrice: orderItems.totalPrice,
        })
        .from(orderItems)
        .where(gte(orderItems.createdAt, cutoff)),
      db
        .select({
          source: analyticsEvents.source,
          device: analyticsEvents.device,
        })
        .from(analyticsEvents)
        .where(gte(analyticsEvents.createdAt, cutoff)),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(userRoles)
        .where(ne(userRoles.role, "owner")),
    ]);

    const activeOrders = orderRows.filter((o) => o.status !== "cancelled");
    const totalRevenue = activeOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = activeOrders.length;
    const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    const monthlyMap = new Map<string, { revenue: number; orders: number; customers: number }>();
    for (const o of activeOrders) {
      const monthKey = o.createdAt.toLocaleString("en-US", { month: "short", year: "2-digit" });
      const cur = monthlyMap.get(monthKey) ?? { revenue: 0, orders: 0, customers: 0 };
      cur.revenue += Number(o.total);
      cur.orders += 1;
      monthlyMap.set(monthKey, cur);
    }

    const productMap = new Map<string, { sales: number; revenue: number }>();
    for (const it of itemRows) {
      const cur = productMap.get(it.productName) ?? { sales: 0, revenue: 0 };
      cur.sales += it.quantity;
      cur.revenue += Number(it.totalPrice);
      productMap.set(it.productName, cur);
    }

    const topProducts = Array.from(productMap.entries())
      .map(([name, stats]) => ({ name, ...stats }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const dayOrder = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const dailyMap = new Map<string, { orders: number; returns: number }>();
    for (const d of dayOrder) dailyMap.set(d, { orders: 0, returns: 0 });
    for (const o of orderRows) {
      const day = dayOrder[o.createdAt.getDay()] ?? "Sun";
      const cur = dailyMap.get(day)!;
      if (o.status === "refunded" || o.status === "cancelled") cur.returns += 1;
      else cur.orders += 1;
    }

    const sourceMap = new Map<string, number>();
    for (const ev of eventRows) {
      const key = ev.source || "Direct";
      sourceMap.set(key, (sourceMap.get(key) ?? 0) + 1);
    }
    const totalEvents = Math.max(1, eventRows.length);
    const chartVars = [
      "hsl(var(--chart-1))",
      "hsl(var(--chart-2))",
      "hsl(var(--chart-3))",
      "hsl(var(--chart-4))",
      "hsl(var(--chart-5))",
    ];
    const trafficSources = Array.from(sourceMap.entries()).map(([name, count], idx) => ({
      name,
      value: Math.round((count / totalEvents) * 100),
      fill: chartVars[idx % chartVars.length],
    }));

    return ok({
      kpi: {
        totalRevenue,
        revenueChange: 0,
        totalOrders,
        ordersChange: 0,
        newCustomers: custCount?.count ?? 0,
        customersChange: 0,
        avgOrderValue,
        aovChange: 0,
      },
      revenueData: Array.from(monthlyMap.entries()).map(([month, v]) => ({ month, ...v })),
      topProducts,
      dailyOrders: dayOrder.map((day) => ({ day, ...dailyMap.get(day)! })),
      demographics: [],
      trafficSources,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
