import { asc, desc, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import {
  collections,
  productCollections,
  productImages,
  products,
  productVariants,
  requireDb,
} from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    if (!product) {
      return fail("NOT_FOUND", "Product not found.", 404);
    }

    const [images, variants, colRows] = await Promise.all([
      db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, product.id))
        .orderBy(desc(productImages.isPrimary), asc(productImages.position)),
      db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, product.id))
        .orderBy(asc(productVariants.price)),
      db
        .select({ slug: collections.slug })
        .from(productCollections)
        .innerJoin(
          collections,
          eq(productCollections.collectionId, collections.id)
        )
        .where(eq(productCollections.productId, product.id))
        .limit(1),
    ]);

    return ok({
      product: {
        id: product.id,
        name: product.name,
        slug: product.slug,
        subtitle: product.subtitle ?? "",
        description: product.description ?? "",
        shortDescription: product.shortDescription ?? "",
        price: Number(product.price),
        category: product.category ?? "",
        collection: colRows[0]?.slug ?? "",
        status: product.status,
        featured: product.featured,
        seoTitle: product.metaTitle ?? "",
        seoDescription: product.metaDescription ?? "",
        notes: [
          ...(product.topNotes ?? []),
          ...(product.heartNotes ?? []),
          ...(product.baseNotes ?? []),
        ],
        images: images.map((i) => i.url),
        variants: variants.map((v) => ({
          id: v.id,
          size: v.name,
          price: Number(v.price),
          sku: v.sku ?? "",
          stock: v.quantity,
        })),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = adminProductSchema.partial().parse(raw);

    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!existing) return null;

      const nextPrice =
        parsed.price ?? parsed.variants?.[0]?.price ?? Number(existing.price);
      const nextQty =
        parsed.variants && parsed.variants.length > 0
          ? parsed.variants.reduce((sum, v) => sum + v.stock, 0)
          : (parsed.quantity ?? existing.quantity);

      const [row] = await tx
        .update(products)
        .set({
          ...(parsed.name !== undefined ? { name: parsed.name } : {}),
          ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
          ...(parsed.subtitle !== undefined
            ? { subtitle: parsed.subtitle }
            : {}),
          ...(parsed.description !== undefined
            ? { description: parsed.description }
            : {}),
          ...(parsed.shortDescription !== undefined
            ? { shortDescription: parsed.shortDescription }
            : {}),
          ...(parsed.category !== undefined
            ? { category: parsed.category }
            : {}),
          ...(parsed.fragranceFamily !== undefined
            ? { fragranceFamily: parsed.fragranceFamily }
            : {}),
          ...(parsed.status !== undefined ? { status: parsed.status } : {}),
          ...(parsed.featured !== undefined
            ? { featured: parsed.featured }
            : {}),
          ...(parsed.seoTitle !== undefined
            ? { metaTitle: parsed.seoTitle }
            : {}),
          ...(parsed.seoDescription !== undefined
            ? { metaDescription: parsed.seoDescription }
            : {}),
          ...(parsed.notes !== undefined
            ? { topNotes: parsed.notes.filter(Boolean) }
            : {}),
          ...(parsed.topNotes !== undefined
            ? { topNotes: parsed.topNotes }
            : {}),
          ...(parsed.heartNotes !== undefined
            ? { heartNotes: parsed.heartNotes }
            : {}),
          ...(parsed.baseNotes !== undefined
            ? { baseNotes: parsed.baseNotes }
            : {}),
          price: nextPrice.toFixed(2),
          quantity: nextQty,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (parsed.variants) {
        await tx
          .delete(productVariants)
          .where(eq(productVariants.productId, id));
        if (parsed.variants.length > 0) {
          await tx.insert(productVariants).values(
            parsed.variants.map((v) => ({
              productId: id,
              name: v.size,
              sku: v.sku ?? null,
              price: v.price.toFixed(2),
              quantity: v.stock,
              volumeMl: v.volumeMl ?? null,
            }))
          );
        }
      }

      if (parsed.images) {
        await tx.delete(productImages).where(eq(productImages.productId, id));
        if (parsed.images.length > 0) {
          await tx.insert(productImages).values(
            parsed.images.map((url, index) => ({
              productId: id,
              url,
              position: index,
              isPrimary: index === 0,
            }))
          );
        }
      }

      if (parsed.collectionSlug !== undefined) {
        await tx
          .delete(productCollections)
          .where(eq(productCollections.productId, id));
        if (parsed.collectionSlug) {
          const [col] = await tx
            .select({ id: collections.id })
            .from(collections)
            .where(eq(collections.slug, parsed.collectionSlug))
            .limit(1);
          if (col) {
            await tx
              .insert(productCollections)
              .values({ productId: id, collectionId: col.id });
          }
        }
      }

      return row;
    });

    if (!updated) {
      return fail("NOT_FOUND", "Product not found.", 404);
    }

    revalidateTag("catalog", { expire: 0 });
    return ok({ product: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    // Staff cannot delete products per RBAC matrix
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const deleted = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning({ id: products.id });

    if (deleted.length === 0) {
      return fail("NOT_FOUND", "Product not found.", 404);
    }

    revalidateTag("catalog", { expire: 0 });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
