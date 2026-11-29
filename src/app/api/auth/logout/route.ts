import { NextRequest } from "next/server";
import { assertAllowedOrigin, handleApiError, ok } from "@/lib/api";
import { clearAuthCookies, REFRESH_COOKIE_NAME, revokeRefreshToken } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    const response = ok({ loggedOut: true });
    clearAuthCookies(response);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
