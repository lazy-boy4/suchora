import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { requireDb, userRoles, users } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import { createSessionTokens, pickHighestRole, setAuthCookies, verifyPassword } from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const loginBodySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z.string().min(1, "Password is required").max(128),
  remember: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`auth:login:ip:${ip}`, { limit: 15, windowMs: 15 * 60_000 });
  if (!ipLimit.allowed) return rateLimitExceededResponse(ipLimit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = loginBodySchema.parse(raw);
    const normalizedEmail = parsed.email.toLowerCase();

    const accountLimit = checkRateLimit(`auth:login:acct:${ip}:${normalizedEmail}`, {
      limit: 8,
      windowMs: 15 * 60_000,
    });
    if (!accountLimit.allowed) return rateLimitExceededResponse(accountLimit.retryAfterSec);

    const [userRow] = await db
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (!userRow) {
      return fail("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    const validPassword = await verifyPassword(parsed.password, userRow.passwordHash);
    if (!validPassword) {
      return fail("INVALID_CREDENTIALS", "Invalid email or password.", 401);
    }

    const roleRows = await db
      .select({ role: userRoles.role })
      .from(userRoles)
      .where(eq(userRoles.userId, userRow.id));

    const role = pickHighestRole(roleRows.map((r) => r.role));
    const remember = Boolean(parsed.remember);
    const { accessToken, refreshToken } = await createSessionTokens(userRow.id, role, remember);

    const user = {
      id: userRow.id,
      email: userRow.email,
      firstName: userRow.firstName ?? "",
      lastName: userRow.lastName ?? "",
      phone: userRow.phone,
      role,
      createdAt: userRow.createdAt.toISOString(),
    };

    const response = ok({ user });
    setAuthCookies(response, accessToken, refreshToken, remember);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
