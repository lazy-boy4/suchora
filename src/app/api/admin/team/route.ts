import { and, eq, inArray } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb, userRoles, users } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import {
  generateOpaqueToken,
  hashPassword,
  pickHighestRole,
  requireRole,
} from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";

const inviteMemberSchema = z.object({
  email: z.string().trim().email().max(255),
  role: z.enum(["manager", "staff"]),
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();

    const rows = await db
      .select({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        updatedAt: users.updatedAt,
        role: userRoles.role,
      })
      .from(users)
      .innerJoin(userRoles, eq(users.id, userRoles.userId))
      .where(inArray(userRoles.role, ["owner", "manager", "staff"]));

    const byUser = new Map<
      string,
      {
        id: string;
        name: string;
        email: string;
        roles: Array<"owner" | "manager" | "staff" | "customer">;
        lastActive: string;
      }
    >();

    for (const row of rows) {
      const existing = byUser.get(row.id);
      if (existing) {
        existing.roles.push(row.role);
      } else {
        byUser.set(row.id, {
          id: row.id,
          name:
            [row.firstName, row.lastName].filter(Boolean).join(" ") ||
            row.email,
          email: row.email,
          roles: [row.role],
          lastActive: row.updatedAt.toISOString(),
        });
      }
    }

    const members = Array.from(byUser.values()).map((m) => ({
      id: m.id,
      name: m.name,
      email: m.email,
      role: pickHighestRole(m.roles),
      status: "active",
      lastActive: m.lastActive,
    }));

    return ok({ members });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    // Only owners can grant admin/staff roles
    const { errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = inviteMemberSchema.parse(raw);
    const normalizedEmail = parsed.email.toLowerCase();

    const member = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      let userId = existing?.id;
      if (!userId) {
        const tempPasswordHash = await hashPassword(generateOpaqueToken());
        const [inserted] = await tx
          .insert(users)
          .values({
            email: normalizedEmail,
            passwordHash: tempPasswordHash,
            firstName: parsed.firstName ?? null,
            lastName: parsed.lastName ?? null,
          })
          .returning({ id: users.id });
        userId = inserted.id;
      } else {
        await tx
          .delete(userRoles)
          .where(
            and(
              eq(userRoles.userId, userId),
              inArray(userRoles.role, ["manager", "staff"])
            )
          );
      }

      await tx
        .insert(userRoles)
        .values({ userId, role: parsed.role })
        .onConflictDoNothing();

      return { id: userId, email: normalizedEmail, role: parsed.role };
    });

    await sendTransactionalEmail({
      to: member.email,
      subject: "You have been invited to Suchora Atelier Admin",
      text: `You have been assigned the ${member.role} role at Suchora. Reset your password on /auth to sign in.`,
    });

    return ok({ member }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
