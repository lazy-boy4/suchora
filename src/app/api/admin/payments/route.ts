import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import { requireDb, storeSettings } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import {
  getServerSiteConfig,
  saveServerSiteConfig,
} from "@/lib/siteConfigServer";

const PAYMENT_PROVIDERS_KEY = "payment_providers";

const updatePaymentsSchema = z.object({
  providers: z
    .array(
      z.object({
        id: z.enum(["bkash", "nagad", "rocket", "upay", "uddoktapay"]),
        enabled: z.boolean(),
        configured: z.boolean(),
        testMode: z.boolean().default(false),
        credentials: z.record(z.string()).optional(),
      })
    )
    .optional(),
  cod: z
    .object({
      enabled: z.boolean(),
      additionalFee: z.number().min(0).nullable(),
      minimumOrder: z.number().min(0).nullable(),
      maximumOrder: z.number().min(0).nullable(),
      restrictedAreas: z.array(z.string()),
    })
    .optional(),
});

function maskSecretRecord(
  creds: Record<string, string> | undefined
): Record<string, string> {
  if (!creds) return {};
  const masked: Record<string, string> = {};
  for (const [k, v] of Object.entries(creds)) {
    if (!v) {
      masked[k] = "";
    } else if (/secret|password|key/i.test(k)) {
      masked[k] = v.length > 4 ? `••••${v.slice(-4)}` : "••••";
    } else {
      masked[k] = v;
    }
  }
  return masked;
}

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const [config, [stored]] = await Promise.all([
      getServerSiteConfig(),
      db
        .select({ value: storeSettings.value })
        .from(storeSettings)
        .where(eq(storeSettings.key, PAYMENT_PROVIDERS_KEY))
        .limit(1),
    ]);

    const rawProviders = Array.isArray(stored?.value)
      ? (stored.value as Array<{
          id: string;
          enabled: boolean;
          configured: boolean;
          testMode: boolean;
          credentials?: Record<string, string>;
        }>)
      : [];

    const maskedProviders = rawProviders.map((p) => ({
      ...p,
      credentials: maskSecretRecord(p.credentials),
    }));

    return ok({
      providers: maskedProviders,
      cod: config.commerce.paymentMethods.cashOnDelivery,
      paymentMethods: config.commerce.paymentMethods,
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

    const parsed = updatePaymentsSchema.parse(raw);

    if (parsed.providers) {
      const [existingRow] = await db
        .select({ value: storeSettings.value })
        .from(storeSettings)
        .where(eq(storeSettings.key, PAYMENT_PROVIDERS_KEY))
        .limit(1);
      const existingList = Array.isArray(existingRow?.value)
        ? (existingRow.value as Array<{
            id: string;
            credentials?: Record<string, string>;
          }>)
        : [];
      const mergedProviders = parsed.providers.map((provider) => {
        const prior = existingList.find((item) => item.id === provider.id);
        const mergedCreds: Record<string, string> = {};
        for (const [k, v] of Object.entries(provider.credentials ?? {})) {
          mergedCreds[k] =
            v.startsWith("••••") && prior?.credentials?.[k]
              ? prior.credentials[k]
              : v;
        }
        return { ...provider, credentials: mergedCreds };
      });

      await db
        .insert(storeSettings)
        .values({
          key: PAYMENT_PROVIDERS_KEY,
          value: mergedProviders,
          updatedBy: user.id,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: storeSettings.key,
          set: {
            value: mergedProviders,
            updatedBy: user.id,
            updatedAt: new Date(),
          },
        });
    }

    const currentConfig = await getServerSiteConfig();
    const nextPaymentMethods = { ...currentConfig.commerce.paymentMethods };

    if (parsed.providers) {
      for (const p of parsed.providers) {
        if (p.id === "bkash") nextPaymentMethods.bkash = p.enabled;
        if (p.id === "nagad") nextPaymentMethods.nagad = p.enabled;
        if (p.id === "rocket") nextPaymentMethods.rocket = p.enabled;
        if (p.id === "upay") nextPaymentMethods.upay = p.enabled;
        if (p.id === "uddoktapay") nextPaymentMethods.uddoktaPay = p.enabled;
      }
    }

    if (parsed.cod) {
      nextPaymentMethods.cashOnDelivery = {
        enabled: parsed.cod.enabled,
        fee: parsed.cod.additionalFee,
        minimumOrder: parsed.cod.minimumOrder,
        maximumOrder: parsed.cod.maximumOrder,
        restrictedAreas: parsed.cod.restrictedAreas,
      };
    }

    await saveServerSiteConfig(
      {
        ...currentConfig,
        commerce: {
          ...currentConfig.commerce,
          paymentMethods: nextPaymentMethods,
        },
      },
      user.id
    );

    revalidateTag("site-config", { expire: 0 });
    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
