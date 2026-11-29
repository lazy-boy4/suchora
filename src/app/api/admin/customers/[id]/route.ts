import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { customerAddresses, customerProfiles, orders, requireDb, users } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const updateCustomerSchema = z.object({
  tags: z.array(z.string().trim().min(1).max(50)).max(25),
});

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phone: users.phone,
        createdAt: users.createdAt,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!user) return fail("NOT_FOUND", "Customer not found.", 404);

    const [[profile], addresses, customerOrders] = await Promise.all([
      db.select().from(customerProfiles).where(eq(customerProfiles.userId, id)).limit(1),
      db.select().from(customerAddresses).where(eq(customerAddresses.userId, id)),
      db
        .select()
        .from(orders)
        .where(eq(orders.customerId, id))
        .orderBy(desc(orders.createdAt))
        .limit(20),
    ]);

    return ok({
      customer: {
        ...user,
        profile: profile ?? null,
        addresses,
        orders: customerOrders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          total: Number(o.total),
          status: o.status,
          createdAt: o.createdAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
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

    const { tags } = updateCustomerSchema.parse(raw);

    await db
      .insert(customerProfiles)
      .values({ userId: id, tags })
      .onConflictDoUpdate({
        target: customerProfiles.userId,
        set: { tags, updatedAt: new Date() },
      });

    return ok({ tags });
  } catch (error) {
    return handleApiError(error);
  }
}
