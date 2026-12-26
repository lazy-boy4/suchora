import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { siteConfigSchema } from "@/lib/siteConfig";
import {
  getServerSiteConfig,
  saveServerSiteConfig,
} from "@/lib/siteConfigServer";

const homepageSchema = siteConfigSchema.shape.homepage;

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const config = await getServerSiteConfig();
    return ok({ homepage: config.homepage });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
    ]);
    if (errorResponse) return errorResponse;

    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const candidate =
      "homepage" in raw ? (raw as { homepage: unknown }).homepage : raw;
    const validatedHomepage = homepageSchema.parse(candidate);
    const current = await getServerSiteConfig();
    const saved = await saveServerSiteConfig(
      { ...current, homepage: validatedHomepage },
      user.id
    );

    revalidateTag("site-config", { expire: 0 });
    return ok({ homepage: saved.homepage });
  } catch (error) {
    return handleApiError(error);
  }
}
