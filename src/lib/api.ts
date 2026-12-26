import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { DatabaseUnavailableError } from "@/db";

export interface ApiMeta {
  page: number;
  per_page: number;
  total: number;
  total_pages: number;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  data?: T;
  meta?: ApiMeta;
  error?: ApiErrorPayload;
}

export function ok<T>(
  data: T,
  meta?: ApiMeta,
  status = 200
): NextResponse<ApiEnvelope<T>> {
  const body: ApiEnvelope<T> = { success: true, data };
  if (meta) body.meta = meta;
  return NextResponse.json(body, { status });
}

export function fail(
  code: string,
  message: string,
  status = 400,
  details?: unknown
): NextResponse<ApiEnvelope<never>> {
  const error: ApiErrorPayload = { code, message };
  if (details !== undefined) error.details = details;
  return NextResponse.json({ success: false, error }, { status });
}

export function handleApiError(
  error: unknown
): NextResponse<ApiEnvelope<never>> {
  if (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    (error as { digest?: unknown }).digest === "NEXT_PRERENDER_INTERRUPTED"
  ) {
    throw error;
  }
  if (error instanceof DatabaseUnavailableError) {
    return fail("DATABASE_UNAVAILABLE", error.message, 503);
  }
  if (error instanceof ZodError) {
    return fail(
      "VALIDATION_ERROR",
      error.issues[0]?.message ?? "Invalid request payload.",
      400,
      error.issues
    );
  }

  const pgCode =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code)
      : undefined;

  if (pgCode === "23505") {
    return fail(
      "CONFLICT",
      "A record with this unique value already exists.",
      409
    );
  }
  if (pgCode === "23503") {
    return fail(
      "INVALID_REFERENCE",
      "Referenced resource does not exist.",
      400
    );
  }
  if (pgCode === "22P02") {
    return fail("INVALID_ID", "Invalid identifier format.", 400);
  }

  console.error("API error:", error);
  return fail("INTERNAL_ERROR", "An unexpected error occurred.", 500);
}

export function parsePagination(
  searchParams: URLSearchParams,
  defaultPerPage = 20
) {
  const rawPage = Number(searchParams.get("page") ?? "1");
  const rawPerPage = Number(
    searchParams.get("per_page") ??
      searchParams.get("limit") ??
      String(defaultPerPage)
  );
  const page =
    Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const perPage =
    Number.isFinite(rawPerPage) && rawPerPage >= 1
      ? Math.min(100, Math.floor(rawPerPage))
      : defaultPerPage;
  return {
    page,
    perPage,
    offset: (page - 1) * perPage,
  };
}

export function buildMeta(
  page: number,
  perPage: number,
  total: number
): ApiMeta {
  return {
    page,
    per_page: perPage,
    total,
    total_pages: Math.max(1, Math.ceil(total / perPage)),
  };
}

export function getClientIp(request: NextRequest | Request): string {
  const platformIp =
    request.headers.get("x-vercel-forwarded-for") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip");
  if (platformIp) {
    const trimmed = platformIp.split(",")[0]?.trim();
    if (trimmed) return trimmed;
  }

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Use rightmost proxy-appended IP so client-prepended headers cannot bypass rate limits.
    const parts = forwarded
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }

  return "127.0.0.1";
}

/**
 * Verifies same-origin or explicitly configured CORS_ORIGIN on mutating requests
 * to protect cookie-authenticated endpoints against cross-site request forgery.
 */
export function assertAllowedOrigin(
  request: NextRequest
): NextResponse<ApiEnvelope<never>> | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  const allowed = new Set<string>();
  const isProd = process.env.NODE_ENV === "production";

  for (const envUrl of [
    process.env.CORS_ORIGIN,
    process.env.NEXT_PUBLIC_SITE_URL,
  ]) {
    if (envUrl?.trim()) {
      for (const part of envUrl.split(",")) {
        const trimmed = part.trim().replace(/\/$/, "");
        if (trimmed) allowed.add(trimmed);
      }
    }
  }

  const requestHost = request.headers.get("host");
  if (requestHost) {
    if (isProd) {
      if (allowed.size === 0) {
        allowed.add(`https://${requestHost}`);
      }
    } else {
      const proto = request.nextUrl.protocol || "http:";
      allowed.add(`${proto}//${requestHost}`);
      allowed.add(`http://${requestHost}`);
      allowed.add(`https://${requestHost}`);
    }
  }

  if (!allowed.has(origin.replace(/\/$/, ""))) {
    return fail("FORBIDDEN_ORIGIN", "Request origin is not allowed.", 403);
  }
  return null;
}
