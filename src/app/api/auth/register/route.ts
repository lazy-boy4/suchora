import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { customerProfiles, newsletterSubscribers, requireDb, userRoles, users } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { createSessionTokens, hashPassword, setAuthCookies } from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const registerBodySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(100),
  lastName: z.string().trim().min(1, "Last name is required").max(100),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password must be less than 128 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  newsletter: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`auth:register:${ip}`, { limit: 10, windowMs: 15 * 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = registerBodySchema.parse(raw);
    const normalizedEmail = parsed.email.toLowerCase();

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing) {
      return fail("EMAIL_IN_USE", "An account with this email already exists.", 409);
    }

    const passwordHash = await hashPassword(parsed.password);

    const createdUser = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(users)
        .values({
          email: normalizedEmail,
          passwordHash,
          firstName: parsed.firstName,
          lastName: parsed.lastName,
        })
        .returning({
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          phone: users.phone,
          createdAt: users.createdAt,
        });

      await tx.insert(userRoles).values({
        userId: inserted.id,
        role: "customer",
      });

      await tx.insert(customerProfiles).values({
        userId: inserted.id,
        acceptsMarketing: Boolean(parsed.newsletter),
        marketingOptInDate: parsed.newsletter ? new Date() : null,
      });

      if (parsed.newsletter) {
        await tx
          .insert(newsletterSubscribers)
          .values({ email: normalizedEmail, subscribed: true })
          .onConflictDoUpdate({
            target: newsletterSubscribers.email,
            set: { subscribed: true },
          });
      }

      return inserted;
    });

    const { accessToken, refreshToken } = await createSessionTokens(createdUser.id, "customer", false);

    const user = {
      id: createdUser.id,
      email: createdUser.email,
      firstName: createdUser.firstName ?? "",
      lastName: createdUser.lastName ?? "",
      phone: createdUser.phone,
      role: "customer" as const,
      createdAt: createdUser.createdAt.toISOString(),
    };

    const response = ok({ user }, undefined, 201);
    setAuthCookies(response, accessToken, refreshToken, false);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
