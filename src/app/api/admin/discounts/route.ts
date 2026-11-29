import { desc } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { discounts, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const discountBodySchema = z.object({
  code: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[A-Z0-9]+$/, "Code must contain uppercase letters and numbers only")
    .transform((v) => v.toUpperCase()),
  description: z.string().max(500).optional().nullable(),
  type: z.enum(["percentage", "fixed_amount", "free_shipping", "fixed", "shipping"]),
  value: z.coerce.number().min(0),
  minOrderAmount: z.coerce.number().min(0).optional().nullable(),
  minimumPurchase: z.coerce.number().min(0).optional().nullable(),
  usageLimit: z.coerce.number().int().min(1).optional().nullable(),
  maximumUses: z.coerce.number().int().min(1).optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
});

function mapDiscountType(
  rawType: z.infer<typeof discountBodySchema>["type"],
): "percentage" | "fixed_amount" | "free_shipping" {
  if (rawType === "fixed") return "fixed_amount";
  if (rawType === "shipping") return "free_shipping";
  return rawType;
}

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const rows = await db.select().from(discounts).orderBy(desc(discounts.createdAt));

    return ok({
      discounts: rows.map((row) => ({
        id: row.id,
        code: row.code,
        description: row.description,
        type: row.type,
        value: Number(row.value),
        usageCount: row.currentUses,
        usageLimit: row.maximumUses,
        minimumPurchase: row.minimumPurchase ? Number(row.minimumPurchase) : null,
        status: row.isActive ? "active" : "inactive",
        isActive: row.isActive,
        expiresAt: row.expiresAt ? row.expiresAt.toISOString().split("T")[0] : null,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = discountBodySchema.parse(raw);
    const minPurchase = parsed.minimumPurchase ?? parsed.minOrderAmount ?? null;
    const maxUses = parsed.maximumUses ?? parsed.usageLimit ?? null;

    const [created] = await db
      .insert(discounts)
      .values({
        code: parsed.code,
        description: parsed.description ?? null,
        type: mapDiscountType(parsed.type),
        value: parsed.value.toFixed(2),
        minimumPurchase: minPurchase !== null ? minPurchase.toFixed(2) : null,
        maximumUses: maxUses,
        expiresAt: parsed.expiresAt ? new Date(parsed.expiresAt) : null,
        isActive: parsed.isActive,
        createdBy: user.id,
      })
      .returning();

    return ok({ discount: created }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
