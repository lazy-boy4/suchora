import { and, eq, inArray, sql } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb, userRoles } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const updateRoleSchema = z.object({
  role: z.enum(["owner", "manager", "staff", "customer"]),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user: actor, errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const { role } = updateRoleSchema.parse(raw);

    if (actor.id === id && role !== "owner") {
      const [{ ownerCount }] = await db
        .select({ ownerCount: sql<number>`count(*)::int` })
        .from(userRoles)
        .where(eq(userRoles.role, "owner"));
      if (ownerCount <= 1) {
        return fail("LAST_OWNER", "Cannot demote the last remaining owner.", 400);
      }
    }

    await db.transaction(async (tx) => {
      await tx.delete(userRoles).where(eq(userRoles.userId, id));
      await tx.insert(userRoles).values({ userId: id, role });
    });

    return ok({ id, role });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  return PATCH(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user: actor, errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    if (actor.id === id) {
      return fail("SELF_REMOVAL_FORBIDDEN", "Owners cannot remove themselves.", 400);
    }

    const db = requireDb();
    await db
      .delete(userRoles)
      .where(
        and(
          eq(userRoles.userId, id),
          inArray(userRoles.role, ["owner", "manager", "staff"]),
        ),
      );

    await db
      .insert(userRoles)
      .values({ userId: id, role: "customer" })
      .onConflictDoNothing();

    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
