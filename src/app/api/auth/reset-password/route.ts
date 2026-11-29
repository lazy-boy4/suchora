import { NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { z } from "zod";
import { passwordResetTokens, refreshTokens, requireDb, users } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { hashPassword, hashToken } from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const resetSchema = z.object({
  token: z.string().trim().min(10, "Invalid reset token"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be less than 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`auth:reset:${ip}`, { limit: 10, windowMs: 15 * 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const { token, password } = resetSchema.parse(raw);
    const tokenHash = hashToken(token);

    const [record] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.tokenHash, tokenHash),
          isNull(passwordResetTokens.usedAt),
          gt(passwordResetTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!record) {
      return fail("INVALID_OR_EXPIRED_TOKEN", "Reset token is invalid or has expired.", 400);
    }

    const passwordHash = await hashPassword(password);

    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, record.userId));

      await tx
        .update(passwordResetTokens)
        .set({ usedAt: new Date() })
        .where(eq(passwordResetTokens.id, record.id));

      await tx
        .update(refreshTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(refreshTokens.userId, record.userId), isNull(refreshTokens.revokedAt)));
    });

    return ok({ reset: true });
  } catch (error) {
    return handleApiError(error);
  }
}
