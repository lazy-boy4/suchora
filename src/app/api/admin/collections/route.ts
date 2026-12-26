import { asc, inArray, sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { collections, productCollections, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { collectionBodySchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const rows = await db
      .select()
      .from(collections)
      .orderBy(asc(collections.sortOrder), asc(collections.name));

    const counts =
      rows.length > 0
        ? await db
            .select({
              collectionId: productCollections.collectionId,
              count: sql<number>`count(*)::int`,
            })
            .from(productCollections)
            .where(
              inArray(
                productCollections.collectionId,
                rows.map((r) => r.id)
              )
            )
            .groupBy(productCollections.collectionId)
        : [];
    const countMap = new Map(counts.map((c) => [c.collectionId, c.count]));

    return ok({
      collections: rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description ?? "",
        image: row.imageUrl ?? "/images/product-midnight.jpg",
        status: row.status,
        isFeatured: row.isFeatured,
        sortOrder: row.sortOrder,
        productCount: countMap.get(row.id) ?? 0,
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
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = collectionBodySchema.parse(raw);

    const [created] = await db
      .insert(collections)
      .values({
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description ?? null,
        imageUrl: parsed.imageUrl ?? null,
        status: parsed.status,
        isFeatured: parsed.isFeatured,
        metaTitle: parsed.seoTitle ?? null,
        metaDescription: parsed.seoDescription ?? null,
      })
      .returning();

    revalidateTag("catalog", { expire: 0 });
    return ok({ collection: created }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
