import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { getDb, refreshTokens, requireDb, userRoles, users } from "@/db";
import { fail, type ApiEnvelope } from "@/lib/api";

export type UserRole = "owner" | "manager" | "staff" | "customer";

export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: UserRole;
  createdAt: string;
}

export const BCRYPT_COST = 12;
export const ACCESS_COOKIE_NAME = "suchora_access_token";
export const REFRESH_COOKIE_NAME = "suchora_refresh_token";
export const ORDER_RECEIPT_COOKIE_NAME = "suchora_order_receipt";

const ACCESS_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
const REFRESH_REMEMBER_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days

const ROLE_PRIORITY: Record<UserRole, number> = {
  owner: 4,
  manager: 3,
  staff: 2,
  customer: 1,
};

let devEphemeralSecret: Uint8Array | null = null;

function getJwtSecretBytes(kind: "access" | "refresh"): Uint8Array {
  const envValue =
    kind === "access"
      ? process.env.JWT_SECRET?.trim()
      : process.env.JWT_REFRESH_SECRET?.trim() ||
        process.env.JWT_SECRET?.trim();

  if (envValue && envValue.length >= 16) {
    return new TextEncoder().encode(envValue);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      `Missing required ${kind === "access" ? "JWT_SECRET" : "JWT_REFRESH_SECRET"} environment variable.`
    );
  }

  if (!devEphemeralSecret) {
    devEphemeralSecret = crypto.randomBytes(32);
  }
  return devEphemeralSecret;
}

export function pickHighestRole(roles: UserRole[]): UserRole {
  if (roles.length === 0) return "customer";
  return (
    roles.toSorted((a, b) => ROLE_PRIORITY[b] - ROLE_PRIORITY[a])[0] ??
    "customer"
  );
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_COST);
}

export async function verifyPassword(
  password: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function generateOpaqueToken(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export async function signAccessToken(
  userId: string,
  role: UserRole
): Promise<string> {
  return new SignJWT({ sub: userId, role, type: "access" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
    .sign(getJwtSecretBytes("access"));
}

export async function verifyAccessToken(
  token: string
): Promise<{ userId: string; role: UserRole } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes("access"));
    if (payload.type !== "access" || typeof payload.sub !== "string")
      return null;
    const role = payload.role;
    if (
      role !== "owner" &&
      role !== "manager" &&
      role !== "staff" &&
      role !== "customer"
    ) {
      return null;
    }
    return { userId: payload.sub, role };
  } catch {
    return null;
  }
}

export async function signOrderReceiptToken(
  orderId: string,
  email: string
): Promise<string> {
  return new SignJWT({
    orderId,
    email: email.toLowerCase(),
    type: "order_receipt",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getJwtSecretBytes("access"));
}

export async function verifyOrderReceiptToken(
  token: string
): Promise<{ orderId: string; email: string } | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes("access"));
    if (
      payload.type !== "order_receipt" ||
      typeof payload.orderId !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return { orderId: payload.orderId, email: payload.email };
  } catch {
    return null;
  }
}

export function setAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken: string,
  remember = false
): void {
  const secure = process.env.NODE_ENV === "production";
  const refreshMaxAge = remember
    ? REFRESH_REMEMBER_TTL_SECONDS
    : REFRESH_TTL_SECONDS;

  response.cookies.set(ACCESS_COOKIE_NAME, accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: ACCESS_TTL_SECONDS,
  });

  response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: refreshMaxAge,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  response.cookies.delete(ACCESS_COOKIE_NAME);
  response.cookies.delete(REFRESH_COOKIE_NAME);
}

export async function createSessionTokens(
  userId: string,
  role: UserRole,
  remember = false
) {
  const db = requireDb();
  const accessToken = await signAccessToken(userId, role);
  const refreshToken = generateOpaqueToken();
  const ttlSeconds = remember
    ? REFRESH_REMEMBER_TTL_SECONDS
    : REFRESH_TTL_SECONDS;

  await db.insert(refreshTokens).values({
    userId,
    tokenHash: hashToken(refreshToken),
    expiresAt: new Date(Date.now() + ttlSeconds * 1000),
  });

  return { accessToken, refreshToken };
}

export async function revokeRefreshToken(rawToken: string): Promise<void> {
  const db = getDb();
  if (!db || !rawToken) return;

  await db
    .update(refreshTokens)
    .set({ revokedAt: new Date() })
    .where(
      and(
        eq(refreshTokens.tokenHash, hashToken(rawToken)),
        isNull(refreshTokens.revokedAt)
      )
    );
}

export async function loadAuthUserById(
  userId: string
): Promise<AuthUser | null> {
  const db = getDb();
  if (!db) return null;

  const [userRow] = await db
    .select({
      id: users.id,
      email: users.email,
      firstName: users.firstName,
      lastName: users.lastName,
      phone: users.phone,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) return null;

  const roleRows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(eq(userRoles.userId, userId));

  const role = pickHighestRole(roleRows.map((row) => row.role));

  return {
    id: userRow.id,
    email: userRow.email,
    firstName: userRow.firstName ?? "",
    lastName: userRow.lastName ?? "",
    phone: userRow.phone,
    role,
    createdAt: userRow.createdAt.toISOString(),
  };
}

export async function getSessionUser(
  request?: NextRequest
): Promise<AuthUser | null> {
  if (!getDb()) return null;

  let token: string | undefined;
  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.slice(7).trim();
    } else {
      token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
    }
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  }

  if (token) {
    const claims = await verifyAccessToken(token);
    if (claims) {
      return loadAuthUserById(claims.userId);
    }
  }

  // Fallback: verify non-revoked refresh token if access token expired
  let refreshRaw: string | undefined;
  if (request) {
    refreshRaw = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  } else {
    const cookieStore = await cookies();
    refreshRaw = cookieStore.get(REFRESH_COOKIE_NAME)?.value;
  }
  if (!refreshRaw) return null;

  const db = getDb();
  if (!db) return null;

  const [rt] = await db
    .select({ userId: refreshTokens.userId })
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.tokenHash, hashToken(refreshRaw)),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (!rt) return null;
  return loadAuthUserById(rt.userId);
}

export async function requireAuth(
  request: NextRequest
): Promise<
  | { user: AuthUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse<ApiEnvelope<never>> }
> {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: fail("UNAUTHORIZED", "Authentication required.", 401),
    };
  }
  return { user, errorResponse: null };
}

export async function requireRole(
  request: NextRequest,
  allowedRoles: UserRole[]
): Promise<
  | { user: AuthUser; errorResponse: null }
  | { user: null; errorResponse: NextResponse<ApiEnvelope<never>> }
> {
  const { user, errorResponse } = await requireAuth(request);
  if (errorResponse || !user) {
    return {
      user: null,
      errorResponse:
        errorResponse ?? fail("UNAUTHORIZED", "Authentication required.", 401),
    };
  }
  if (!allowedRoles.includes(user.role)) {
    return {
      user: null,
      errorResponse: fail("FORBIDDEN", "Insufficient permissions.", 403),
    };
  }
  return { user, errorResponse: null };
}
