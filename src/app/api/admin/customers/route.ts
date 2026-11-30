import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { customerProfiles, orders, requireDb, userRoles, users } from "@/db";
import { buildMeta, handleApiError, ok, parsePagination } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const sp = request.nextUrl.searchParams;
    const { page, perPage, offset } = parsePagination(sp, 25);
    const search = sp.get("search")?.trim();

    const conditions = [eq(userRoles.role, "customer")];
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(
          ilike(users.email, pattern),
          ilike(users.firstName, pattern),
          ilike(users.lastName, pattern)
        )!
      );
    }

    const whereClause = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(distinct ${users.id})::int` })
      .from(users)
      .innerJoin(userRoles, eq(users.id, userRoles.userId))
      .where(whereClause);

    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phone: users.phone,
        createdAt: users.createdAt,
        totalOrders: customerProfiles.totalOrders,
        totalSpent: customerProfiles.totalSpent,
        tags: customerProfiles.tags,
      })
      .from(users)
      .innerJoin(userRoles, eq(users.id, userRoles.userId))
      .leftJoin(customerProfiles, eq(users.id, customerProfiles.userId))
      .where(whereClause)
      .orderBy(desc(users.createdAt))
      .limit(perPage)
      .offset(offset);

    const userIds = rows.map((r) => r.id);
    const lastOrderMap = new Map<string, string>();
    if (userIds.length > 0) {
      const recent = await db
        .select({ customerId: orders.customerId, createdAt: orders.createdAt })
        .from(orders)
        .where(inArray(orders.customerId, userIds))
        .orderBy(desc(orders.createdAt));
      for (const r of recent) {
        if (r.customerId && !lastOrderMap.has(r.customerId)) {
          lastOrderMap.set(r.customerId, r.createdAt.toISOString());
        }
      }
    }

    return ok(
      {
        customers: rows.map((row) => ({
          id: row.id,
          name:
            [row.firstName, row.lastName].filter(Boolean).join(" ") ||
            row.email,
          email: row.email,
          phone: row.phone,
          orders: row.totalOrders ?? 0,
          spent: Number(row.totalSpent ?? 0),
          tags: row.tags ?? [],
          lastOrder: lastOrderMap.get(row.id) ?? "-",
          createdAt: row.createdAt.toISOString(),
        })),
      },
      buildMeta(page, perPage, total)
    );
  } catch (error) {
    return handleApiError(error);
  }
}
