import { desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { customerAddresses, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { addressBodySchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const rows = await db
      .select()
      .from(customerAddresses)
      .where(eq(customerAddresses.userId, user.id))
      .orderBy(desc(customerAddresses.isDefaultShipping), desc(customerAddresses.createdAt));

    return ok({ addresses: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = addressBodySchema.parse(raw);

    if (parsed.isDefaultShipping) {
      await db
        .update(customerAddresses)
        .set({ isDefaultShipping: false })
        .where(eq(customerAddresses.userId, user.id));
    }

    const [created] = await db
      .insert(customerAddresses)
      .values({
        userId: user.id,
        label: parsed.label ?? null,
        firstName: parsed.firstName ?? null,
        lastName: parsed.lastName ?? null,
        company: parsed.company ?? null,
        addressLine1: parsed.addressLine1,
        addressLine2: parsed.addressLine2 ?? null,
        city: parsed.city,
        state: parsed.state ?? null,
        postalCode: parsed.postalCode,
        country: parsed.country,
        phone: parsed.phone ?? null,
        isDefaultShipping: Boolean(parsed.isDefaultShipping),
        isDefaultBilling: Boolean(parsed.isDefaultBilling),
      })
      .returning();

    return ok({ address: created }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
