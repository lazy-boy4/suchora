import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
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
import {
  assertAllowedOrigin,
  buildMeta,
  fail,
  handleApiError,
  ok,
  parsePagination,
} from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const sp = request.nextUrl.searchParams;
    const { page, perPage, offset } = parsePagination(sp, 25);
    const search = sp.get("search")?.trim();
    const category = sp.get("category")?.trim();
    const status = sp.get("status")?.trim();

    const conditions = [];
    if (search) {
      const pattern = `%${search}%`;
      conditions.push(
        or(ilike(products.name, pattern), ilike(products.sku, pattern))!
      );
    }
    if (category && category !== "all") {
      conditions.push(eq(products.category, category));
    }
    if (status === "draft" || status === "active" || status === "archived") {
      conditions.push(eq(products.status, status));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(products)
      .where(whereClause);

    const rows = await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.updatedAt))
      .limit(perPage)
      .offset(offset);

    const ids = rows.map((r) => r.id);
    const imagesMap = new Map<string, string>();
    const variantsMap = new Map<
      string,
      Array<typeof productVariants.$inferSelect>
    >();

    if (ids.length > 0) {
      const [imgs, vars] = await Promise.all([
        db
          .select()
          .from(productImages)
          .where(inArray(productImages.productId, ids))
          .orderBy(desc(productImages.isPrimary), productImages.position),
        db
          .select()
          .from(productVariants)
          .where(inArray(productVariants.productId, ids)),
      ]);
      for (const img of imgs) {
        if (!imagesMap.has(img.productId))
          imagesMap.set(img.productId, img.url);
      }
      for (const v of vars) {
        const arr = variantsMap.get(v.productId) ?? [];
        arr.push(v);
        variantsMap.set(v.productId, arr);
      }
    }

    const list = rows.map((row) => {
      const vars = variantsMap.get(row.id) ?? [];
      const totalStock =
        vars.length > 0
          ? vars.reduce((sum, v) => sum + v.quantity, 0)
          : row.quantity;
      const effectivePrice = vars[0]
        ? Number(vars[0].price)
        : Number(row.price);
      const effectiveStatus =
        row.status === "active" && totalStock === 0
          ? "out_of_stock"
          : row.status === "active" && totalStock <= row.lowStockThreshold
            ? "low_stock"
            : row.status;

      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        sku: vars[0]?.sku ?? row.sku ?? "-",
        price: effectivePrice,
        stock: totalStock,
        category: row.category ?? "Unisex",
        status: effectiveStatus,
        rawStatus: row.status,
        featured: row.featured,
        image: imagesMap.get(row.id) ?? "/images/product-essence.jpg",
      };
    });

    return ok({ products: list }, buildMeta(page, perPage, total));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = adminProductSchema.parse(raw);
    const firstVariant = parsed.variants?.[0];
    const basePrice = parsed.price ?? firstVariant?.price ?? 0;
    const baseStock =
      parsed.variants && parsed.variants.length > 0
        ? parsed.variants.reduce((sum, v) => sum + v.stock, 0)
        : parsed.quantity;

    const created = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(products)
        .values({
          slug: parsed.slug,
          name: parsed.name,
          subtitle: parsed.subtitle ?? null,
          description: parsed.description ?? null,
          shortDescription: parsed.shortDescription ?? null,
          price: basePrice.toFixed(2),
          compareAtPrice:
            parsed.compareAtPrice !== null &&
            parsed.compareAtPrice !== undefined
              ? parsed.compareAtPrice.toFixed(2)
              : null,
          costPerItem:
            parsed.costPerItem !== null && parsed.costPerItem !== undefined
              ? parsed.costPerItem.toFixed(2)
              : null,
          sku: parsed.sku ?? firstVariant?.sku ?? null,
          barcode: parsed.barcode ?? null,
          trackQuantity: parsed.trackQuantity,
          quantity: baseStock,
          lowStockThreshold: parsed.lowStockThreshold,
          category: parsed.category ?? null,
          fragranceFamily: parsed.fragranceFamily ?? null,
          topNotes: parsed.topNotes ?? parsed.notes?.filter(Boolean) ?? [],
          heartNotes: parsed.heartNotes ?? [],
          baseNotes: parsed.baseNotes ?? [],
          concentration: parsed.concentration ?? null,
          volumeMl: parsed.volumeMl ?? null,
          metaTitle: parsed.seoTitle ?? null,
          metaDescription: parsed.seoDescription ?? null,
          status: parsed.status,
          featured: parsed.featured,
          createdBy: user.id,
        })
        .returning();

      if (parsed.variants && parsed.variants.length > 0) {
        await tx.insert(productVariants).values(
          parsed.variants.map((v) => ({
            productId: inserted.id,
            name: v.size,
            sku: v.sku ?? null,
            price: v.price.toFixed(2),
            quantity: v.stock,
            volumeMl: v.volumeMl ?? null,
          }))
        );
      }

      if (parsed.images && parsed.images.length > 0) {
        await tx.insert(productImages).values(
          parsed.images.map((url, index) => ({
            productId: inserted.id,
            url,
            position: index,
            isPrimary: index === 0,
          }))
        );
      }

      if (parsed.collectionSlug) {
        const [col] = await tx
          .select({ id: collections.id })
          .from(collections)
          .where(eq(collections.slug, parsed.collectionSlug))
          .limit(1);
        if (col) {
          await tx
            .insert(productCollections)
            .values({ productId: inserted.id, collectionId: col.id })
            .onConflictDoNothing();
        }
      }

      return inserted;
    });

    revalidateTag("catalog", { expire: 0 });
    return ok({ product: created }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
