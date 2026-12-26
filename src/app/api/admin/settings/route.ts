import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { siteConfigSchema } from "@/lib/siteConfig";
import {
  getServerSiteConfig,
  resetServerSiteConfig,
  saveServerSiteConfig,
} from "@/lib/siteConfigServer";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const config = await getServerSiteConfig();
    return ok({ config });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const candidate =
      "config" in raw ? (raw as { config: unknown }).config : raw;
    const parsed = siteConfigSchema.parse(candidate);
    const saved = await saveServerSiteConfig(parsed, user.id);

    revalidateTag("site-config", { expire: 0 });
    return ok({ config: saved });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const reset = await resetServerSiteConfig(user.id);
    revalidateTag("site-config", { expire: 0 });
    return ok({ config: reset });
  } catch (error) {
    return handleApiError(error);
  }
}
