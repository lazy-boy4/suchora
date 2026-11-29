import { and, eq, isNull } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { cartItems, carts, products, productVariants, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";
import { loadSerializedCart } from "@/app/api/cart/route";

const addItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().min(1).max(10).default(1),
});

const updateItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  quantity: z.number().int().min(1).max(10),
});

const deleteItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
});

async function ensureCartId(userId: string): Promise<string> {
  const db = requireDb();
  const [existing] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  if (existing) return existing.id;

  const [created] = await db
    .insert(carts)
    .values({ userId })
    .onConflictDoUpdate({ target: carts.userId, set: { updatedAt: new Date() } })
    .returning({ id: carts.id });
  return created.id;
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

    const parsed = addItemSchema.parse(raw);

    const [product] = await db
      .select({ id: products.id, status: products.status })
      .from(products)
      .where(eq(products.id, parsed.productId))
      .limit(1);

    if (!product || product.status !== "active") {
      return fail("PRODUCT_NOT_FOUND", "Product not available.", 404);
    }

    if (parsed.variantId) {
      const [variant] = await db
        .select({ id: productVariants.id })
        .from(productVariants)
        .where(
          and(
            eq(productVariants.id, parsed.variantId),
            eq(productVariants.productId, product.id),
          ),
        )
        .limit(1);
      if (!variant) {
        return fail("VARIANT_NOT_FOUND", "Variant not found.", 404);
      }
    }

    const cartId = await ensureCartId(user.id);
    const variantClause = parsed.variantId
      ? eq(cartItems.variantId, parsed.variantId)
      : isNull(cartItems.variantId);

    const [existing] = await db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.cartId, cartId),
          eq(cartItems.productId, parsed.productId),
          variantClause,
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .update(cartItems)
        .set({
          quantity: Math.min(10, existing.quantity + parsed.quantity),
          updatedAt: new Date(),
        })
        .where(eq(cartItems.id, existing.id));
    } else {
      await db.insert(cartItems).values({
        cartId,
        productId: parsed.productId,
        variantId: parsed.variantId ?? null,
        quantity: parsed.quantity,
      });
    }

    const items = await loadSerializedCart(db, user.id);
    return ok({ items }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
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

    const parsed = updateItemSchema.parse(raw);
    const cartId = await ensureCartId(user.id);
    const variantClause = parsed.variantId
      ? eq(cartItems.variantId, parsed.variantId)
      : isNull(cartItems.variantId);

    await db
      .update(cartItems)
      .set({ quantity: parsed.quantity, updatedAt: new Date() })
      .where(
        and(
          eq(cartItems.cartId, cartId),
          eq(cartItems.productId, parsed.productId),
          variantClause,
        ),
      );

    const items = await loadSerializedCart(db, user.id);
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest) {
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

    const parsed = deleteItemSchema.parse(raw);
    const cartId = await ensureCartId(user.id);
    const variantClause = parsed.variantId
      ? eq(cartItems.variantId, parsed.variantId)
      : isNull(cartItems.variantId);

    await db
      .delete(cartItems)
      .where(
        and(
          eq(cartItems.cartId, cartId),
          eq(cartItems.productId, parsed.productId),
          variantClause,
        ),
      );

    const items = await loadSerializedCart(db, user.id);
    return ok({ items });
  } catch (error) {
    return handleApiError(error);
  }
}
