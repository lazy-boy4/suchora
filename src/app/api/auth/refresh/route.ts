import { NextRequest } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { refreshTokens, requireDb } from "@/db";
import { assertAllowedOrigin, fail, getClientIp, handleApiError, ok } from "@/lib/api";
import {
  clearAuthCookies,
  createSessionTokens,
  hashToken,
  loadAuthUserById,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`auth:refresh:${ip}`, { limit: 30, windowMs: 15 * 60_000 });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const rawToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!rawToken) {
      return fail("UNAUTHORIZED", "Refresh token missing.", 401);
    }

    const tokenHash = hashToken(rawToken);
    const [existing] = await db
      .select()
      .from(refreshTokens)
      .where(
        and(
          eq(refreshTokens.tokenHash, tokenHash),
          isNull(refreshTokens.revokedAt),
          gt(refreshTokens.expiresAt, new Date()),
        ),
      )
      .limit(1);

    if (!existing) {
      const res = fail("UNAUTHORIZED", "Refresh token invalid or expired.", 401);
      clearAuthCookies(res);
      return res;
    }

    const user = await loadAuthUserById(existing.userId);
    if (!user) {
      const res = fail("UNAUTHORIZED", "Account no longer exists.", 401);
      clearAuthCookies(res);
      return res;
    }

    await db
      .update(refreshTokens)
      .set({ revokedAt: new Date() })
      .where(eq(refreshTokens.id, existing.id));

    const { accessToken, refreshToken } = await createSessionTokens(user.id, user.role, false);
    const response = ok({ user });
    setAuthCookies(response, accessToken, refreshToken, false);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
