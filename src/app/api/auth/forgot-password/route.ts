import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { passwordResetTokens, requireDb, users } from "@/db";
import {
  assertAllowedOrigin,
  fail,
  getClientIp,
  handleApiError,
  ok,
} from "@/lib/api";
import { generateOpaqueToken, hashToken } from "@/lib/auth";
import { sendTransactionalEmail } from "@/lib/email";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const forgotSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`auth:forgot:${ip}`, {
    limit: 5,
    windowMs: 15 * 60_000,
  });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const { email } = forgotSchema.parse(raw);
    const normalizedEmail = email.toLowerCase();

    const [user] = await db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (user) {
      const rawToken = generateOpaqueToken();
      await db.insert(passwordResetTokens).values({
        userId: user.id,
        tokenHash: hashToken(rawToken),
        expiresAt: new Date(Date.now() + 60 * 60_000),
      });

      const baseUrl =
        process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
      await sendTransactionalEmail({
        to: user.email,
        subject: "Reset your Suchora password",
        text: `Reset your password using this link within 1 hour: ${baseUrl}/auth?reset=${rawToken}`,
      });
    }

    return ok({
      message:
        "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
