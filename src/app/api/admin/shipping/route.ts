import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb, storeSettings } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { siteConfigSchema } from "@/lib/siteConfig";
import {
  getServerSiteConfig,
  saveServerSiteConfig,
} from "@/lib/siteConfigServer";

const SHIPPING_META_KEY = "shipping_meta";

const shippingUpdateSchema = z.object({
  shipping: siteConfigSchema.shape.commerce.shape.shipping,
  defaultPackaging: z.string().max(50).optional(),
  processingTime: z.string().max(50).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const [config, [metaRow]] = await Promise.all([
      getServerSiteConfig(),
      db
        .select({ value: storeSettings.value })
        .from(storeSettings)
        .where(eq(storeSettings.key, SHIPPING_META_KEY))
        .limit(1),
    ]);

    return ok({
      shipping: config.commerce.shipping,
      meta: (metaRow?.value as Record<string, string> | undefined) ?? {
        defaultPackaging: "box",
        processingTime: "1-2",
      },
    });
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

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = shippingUpdateSchema.parse(raw);
    const currentConfig = await getServerSiteConfig();

    await saveServerSiteConfig(
      {
        ...currentConfig,
        commerce: {
          ...currentConfig.commerce,
          shipping: parsed.shipping,
        },
      },
      user.id
    );

    if (parsed.defaultPackaging || parsed.processingTime) {
      await db
        .insert(storeSettings)
        .values({
          key: SHIPPING_META_KEY,
          value: {
            defaultPackaging: parsed.defaultPackaging ?? "box",
            processingTime: parsed.processingTime ?? "1-2",
          },
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: storeSettings.key,
          set: {
            value: {
              defaultPackaging: parsed.defaultPackaging ?? "box",
              processingTime: parsed.processingTime ?? "1-2",
            },
            updatedBy: user.id,
            updatedAt: new Date(),
          },
        });
    }

    revalidateTag("site-config", { expire: 0 });
    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
