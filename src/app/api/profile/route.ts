import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { customerProfiles, requireDb, users } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().max(20).optional().nullable(),
  acceptsMarketing: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const [profile] = await db
      .select()
      .from(customerProfiles)
      .where(eq(customerProfiles.userId, user.id))
      .limit(1);

    return ok({
      profile: {
        ...user,
        totalOrders: profile?.totalOrders ?? 0,
        totalSpent: Number(profile?.totalSpent ?? 0),
        acceptsMarketing: profile?.acceptsMarketing ?? false,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = updateProfileSchema.parse(raw);

    const [updated] = await db
      .update(users)
      .set({
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        phone: parsed.phone ?? null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id))
      .returning({
        id: users.id,
        email: users.email,
        firstName: users.firstName,
        lastName: users.lastName,
        phone: users.phone,
        createdAt: users.createdAt,
      });

    if (parsed.acceptsMarketing !== undefined) {
      await db
        .insert(customerProfiles)
        .values({
          userId: user.id,
          acceptsMarketing: parsed.acceptsMarketing,
          marketingOptInDate: parsed.acceptsMarketing ? new Date() : null,
        })
        .onConflictDoUpdate({
          target: customerProfiles.userId,
          set: {
            acceptsMarketing: parsed.acceptsMarketing,
            marketingOptInDate: parsed.acceptsMarketing ? new Date() : null,
            updatedAt: new Date(),
          },
        });
    }

    return ok({
      user: {
        id: updated.id,
        email: updated.email,
        firstName: updated.firstName ?? "",
        lastName: updated.lastName ?? "",
        phone: updated.phone,
        role: user.role,
        createdAt: updated.createdAt.toISOString(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
