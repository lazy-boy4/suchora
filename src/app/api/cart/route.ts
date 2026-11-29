import { and, desc, eq, isNull } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import {
  cartItems,
  carts,
  productImages,
  products,
  productVariants,
  requireDb,
  type Database,
} from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export interface SerializedCartItem {
  id: string;
  productId: string;
  variantId: string | null;
  name: string;
  subtitle: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
  slug: string;
}

async function getOrCreateCart(db: Database, userId: string): Promise<string> {
  const [existing] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  if (existing) return existing.id;

  const [created] = await db
    .insert(carts)
    .values({ userId })
    .onConflictDoUpdate({
      target: carts.userId,
      set: { updatedAt: new Date() },
    })
    .returning({ id: carts.id });

  return created.id;
}

export async function loadSerializedCart(db: Database, userId: string): Promise<SerializedCartItem[]> {
  const [cart] = await db
    .select({ id: carts.id })
    .from(carts)
    .where(eq(carts.userId, userId))
    .limit(1);

  if (!cart) return [];

  const rows = await db
    .select({
      itemId: cartItems.id,
      quantity: cartItems.quantity,
      productId: products.id,
      productName: products.name,
      productSubtitle: products.subtitle,
      productPrice: products.price,
      productVolume: products.volumeMl,
      productSlug: products.slug,
      variantId: productVariants.id,
      variantName: productVariants.name,
      variantPrice: productVariants.price,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .leftJoin(productVariants, eq(cartItems.variantId, productVariants.id))
    .where(eq(cartItems.cartId, cart.id));

  const result: SerializedCartItem[] = [];
  for (const row of rows) {
    const [img] = await db
      .select({ url: productImages.url })
      .from(productImages)
      .where(eq(productImages.productId, row.productId))
      .orderBy(desc(productImages.isPrimary), productImages.position)
      .limit(1);

    result.push({
      id: row.variantId ? `${row.productId}:${row.variantId}` : row.productId,
      productId: row.productId,
      variantId: row.variantId,
      name: row.productName,
      subtitle: row.productSubtitle ?? "",
      size: row.variantName ?? (row.productVolume ? `${row.productVolume}ml` : "Standard"),
      price: Number(row.variantPrice ?? row.productPrice),
      quantity: row.quantity,
      image: img?.url ?? "/images/product-essence.jpg",
      slug: row.productSlug,
    });
  }
  return result;
}

const mergeCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        quantity: z.number().int().min(1).max(10),
      }),
    )
    .max(20),
});

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const items = await loadSerializedCart(db, user.id);
    return ok({ items });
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

    const { items: incoming } = mergeCartSchema.parse(raw);
    const cartId = await getOrCreateCart(db, user.id);

    for (const item of incoming) {
      const [product] = await db
        .select({ id: products.id, status: products.status })
        .from(products)
        .where(eq(products.id, item.productId))
        .limit(1);

      if (!product || product.status !== "active") continue;

      const variantCondition = item.variantId
        ? eq(cartItems.variantId, item.variantId)
        : isNull(cartItems.variantId);

      const [existing] = await db
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.cartId, cartId),
            eq(cartItems.productId, item.productId),
            variantCondition,
          ),
        )
        .limit(1);

      if (existing) {
        await db
          .update(cartItems)
          .set({
            quantity: Math.min(10, existing.quantity + item.quantity),
            updatedAt: new Date(),
          })
          .where(eq(cartItems.id, existing.id));
      } else {
        await db.insert(cartItems).values({
          cartId,
          productId: item.productId,
          variantId: item.variantId ?? null,
          quantity: item.quantity,
        });
      }
    }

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
    const [cart] = await db
      .select({ id: carts.id })
      .from(carts)
      .where(eq(carts.userId, user.id))
      .limit(1);

    if (cart) {
      await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    }

    return ok({ items: [] });
  } catch (error) {
    return handleApiError(error);
  }
}
