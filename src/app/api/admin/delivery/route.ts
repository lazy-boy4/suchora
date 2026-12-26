import { desc, eq, isNotNull } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { orders, requireDb, storeSettings } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import {
  encryptCredentialRecord,
  maskCredentialRecord,
} from "@/lib/secretCrypto";

const DELIVERY_PROVIDERS_KEY = "delivery_providers";

const updateDeliverySchema = z.object({
  providers: z.array(
    z.object({
      id: z.enum(["steadfast", "pathao", "redx"]),
      enabled: z.boolean(),
      configured: z.boolean(),
      credentials: z.record(z.string()).optional(),
    })
  ),
});

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
    ]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const [[stored], shipmentRows] = await Promise.all([
      db
        .select({ value: storeSettings.value })
        .from(storeSettings)
        .where(eq(storeSettings.key, DELIVERY_PROVIDERS_KEY))
        .limit(1),
      db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          trackingNumber: orders.trackingNumber,
          deliveryProvider: orders.deliveryProvider,
          status: orders.status,
          shippingAddress: orders.shippingAddress,
          createdAt: orders.createdAt,
          updatedAt: orders.updatedAt,
        })
        .from(orders)
        .where(isNotNull(orders.trackingNumber))
        .orderBy(desc(orders.updatedAt))
        .limit(50),
    ]);

    const rawProviders = Array.isArray(stored?.value)
      ? (stored.value as Array<{
          id: string;
          enabled: boolean;
          configured: boolean;
          credentials?: Record<string, string>;
        }>)
      : [];

    const maskedProviders = rawProviders.map((p) => ({
      id: p.id,
      enabled: p.enabled,
      configured: p.configured,
      ...(user.role === "owner"
        ? { credentials: maskCredentialRecord(p.credentials) }
        : {}),
    }));

    const shipments = shipmentRows.map((o) => {
      const addr = o.shippingAddress ?? {};
      const status =
        o.status === "delivered"
          ? "delivered"
          : o.status === "shipped"
            ? "in_transit"
            : o.status === "cancelled"
              ? "returned"
              : "pending";
      return {
        id: o.id,
        orderId: o.orderNumber,
        trackingNumber: o.trackingNumber ?? "",
        provider: o.deliveryProvider ?? "steadfast",
        status,
        customerName:
          [addr.firstName, addr.lastName].filter(Boolean).join(" ") ||
          "Customer",
        destination: [addr.city, addr.country].filter(Boolean).join(", "),
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
      };
    });

    return ok({ providers: maskedProviders, shipments });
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

    const parsed = updateDeliverySchema.parse(raw);
    const [existingRow] = await db
      .select({ value: storeSettings.value })
      .from(storeSettings)
      .where(eq(storeSettings.key, DELIVERY_PROVIDERS_KEY))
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
      return { ...provider, credentials: encryptCredentialRecord(mergedCreds) };
    });

    await db
      .insert(storeSettings)
      .values({
        key: DELIVERY_PROVIDERS_KEY,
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

    return ok({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
