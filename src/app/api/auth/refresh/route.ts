import { and, eq, gt, isNull } from "drizzle-orm";
import { NextRequest } from "next/server";
import { refreshTokens, requireDb } from "@/db";
import {
  assertAllowedOrigin,
  fail,
  getClientIp,
  handleApiError,
  ok,
} from "@/lib/api";
import {
  clearAuthCookies,
  createSessionTokens,
  hashToken,
  loadAuthUserById,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
} from "@/lib/auth";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`auth:refresh:${ip}`, {
    limit: 30,
    windowMs: 15 * 60_000,
  });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const rawToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (!rawToken) {
      return fail("UNAUTHORIZED", "Refresh token missing.", 401);
    }

    const tokenHash = hashToken(rawToken);
    const now = new Date();

    const claimed = await db.transaction(async (tx) => {
      const [revoked] = await tx
        .update(refreshTokens)
        .set({ revokedAt: now })
        .where(
          and(
            eq(refreshTokens.tokenHash, tokenHash),
            isNull(refreshTokens.revokedAt),
            gt(refreshTokens.expiresAt, now)
          )
        )
        .returning({
          userId: refreshTokens.userId,
          expiresAt: refreshTokens.expiresAt,
        });
      return revoked ?? null;
    });

    if (!claimed) {
      const res = fail(
        "UNAUTHORIZED",
        "Refresh token invalid or expired.",
        401
      );
      clearAuthCookies(res);
      return res;
    }

    const user = await loadAuthUserById(claimed.userId);
    if (!user) {
      const res = fail("UNAUTHORIZED", "Account no longer exists.", 401);
      clearAuthCookies(res);
      return res;
    }

    const remember =
      claimed.expiresAt.getTime() - now.getTime() > SEVEN_DAYS_MS;
    const { accessToken, refreshToken } = await createSessionTokens(
      user.id,
      user.role,
      remember
    );
    const response = ok({ user });
    setAuthCookies(response, accessToken, refreshToken, remember);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
