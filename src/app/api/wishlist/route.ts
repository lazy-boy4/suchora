import { and, desc, eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { z } from "zod";
import { productImages, products, requireDb, wishlists } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

const wishlistBodySchema = z.object({
  productId: z.string().uuid(),
});

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const rows = await db
      .select({
        wishlistId: wishlists.id,
        productId: products.id,
        slug: products.slug,
        name: products.name,
        subtitle: products.subtitle,
        price: products.price,
      })
      .from(wishlists)
      .innerJoin(products, eq(wishlists.productId, products.id))
      .where(eq(wishlists.userId, user.id))
      .orderBy(desc(wishlists.createdAt));

    const items = await Promise.all(
      rows.map(async (row) => {
        const [img] = await db
          .select({ url: productImages.url })
          .from(productImages)
          .where(eq(productImages.productId, row.productId))
          .orderBy(desc(productImages.isPrimary), productImages.position)
          .limit(1);

        return {
          id: row.wishlistId,
          productId: row.productId,
          slug: row.slug,
          name: row.name,
          subtitle: row.subtitle ?? "",
          price: Number(row.price),
          image: img?.url ?? "/images/product-essence.jpg",
        };
      }),
    );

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

    const { productId } = wishlistBodySchema.parse(raw);

    await db
      .insert(wishlists)
      .values({ userId: user.id, productId })
      .onConflictDoNothing();

    return ok({ added: true }, undefined, 201);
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

    const { productId } = wishlistBodySchema.parse(raw);

    await db
      .delete(wishlists)
      .where(and(eq(wishlists.userId, user.id), eq(wishlists.productId, productId)));

    return ok({ removed: true });
  } catch (error) {
    return handleApiError(error);
  }
}
