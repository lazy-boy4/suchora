import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { productImages, products, productVariants, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const duplicated = await db.transaction(async (tx) => {
      const [source] = await tx
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!source) return null;

      const suffix = Date.now().toString(36);
      const [copy] = await tx
        .insert(products)
        .values({
          slug: `${source.slug}-copy-${suffix}`,
          name: `${source.name} (Copy)`,
          subtitle: source.subtitle,
          description: source.description,
          shortDescription: source.shortDescription,
          price: source.price,
          compareAtPrice: source.compareAtPrice,
          costPerItem: source.costPerItem,
          sku: source.sku ? `${source.sku}-COPY-${suffix}` : null,
          trackQuantity: source.trackQuantity,
          quantity: source.quantity,
          lowStockThreshold: source.lowStockThreshold,
          category: source.category,
          fragranceFamily: source.fragranceFamily,
          topNotes: source.topNotes,
          heartNotes: source.heartNotes,
          baseNotes: source.baseNotes,
          concentration: source.concentration,
          volumeMl: source.volumeMl,
          metaTitle: source.metaTitle,
          metaDescription: source.metaDescription,
          status: "draft",
          featured: false,
          createdBy: user.id,
        })
        .returning();

      const [imgs, vars] = await Promise.all([
        tx
          .select()
          .from(productImages)
          .where(eq(productImages.productId, source.id)),
        tx
          .select()
          .from(productVariants)
          .where(eq(productVariants.productId, source.id)),
      ]);

      if (imgs.length > 0) {
        await tx.insert(productImages).values(
          imgs.map((img) => ({
            productId: copy.id,
            url: img.url,
            altText: img.altText,
            position: img.position,
            isPrimary: img.isPrimary,
          }))
        );
      }
      if (vars.length > 0) {
        await tx.insert(productVariants).values(
          vars.map((v) => ({
            productId: copy.id,
            name: v.name,
            sku: v.sku ? `${v.sku}-COPY-${suffix}` : null,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            quantity: v.quantity,
            volumeMl: v.volumeMl,
          }))
        );
      }

      return copy;
    });

    if (!duplicated) {
      return fail("NOT_FOUND", "Product not found.", 404);
    }

    revalidateTag("catalog", { expire: 0 });
    return ok({ product: duplicated }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
