import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import {
  collections,
  contentPages,
  getDb,
  productCollections,
  productImages,
  products,
  productVariants,
} from "@/db";
import { getServerSiteConfig } from "@/lib/siteConfigServer";

export interface PublicProductSummary {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  shortDescription: string;
  price: number;
  compareAtPrice: number | null;
  category: string;
  fragranceFamily: string | null;
  size: string;
  image: string;
  featured: boolean;
}

export interface PublicProductDetail extends PublicProductSummary {
  description: string;
  concentration: string | null;
  volumeMl: number | null;
  notes: { top: string[]; heart: string[]; base: string[] };
  images: Array<{ id: string; url: string; altText: string | null; isPrimary: boolean }>;
  variants: Array<{
    id: string;
    name: string;
    sku: string | null;
    price: number;
    compareAtPrice: number | null;
    quantity: number;
    volumeMl: number | null;
  }>;
}

export interface PublicCollectionItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  isFeatured: boolean;
  sortOrder: number;
  productCount: number;
}

export interface PublicProductQuery {
  page?: number;
  perPage?: number;
  category?: string;
  collection?: string;
  fragranceFamily?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  search?: string;
  featured?: boolean;
}

export async function getPublicProducts(
  query: PublicProductQuery = {},
): Promise<{ items: PublicProductSummary[]; total: number }> {
  const db = getDb();
  if (!db) return { items: [], total: 0 };

  const page = Math.max(1, query.page ?? 1);
  const perPage = Math.min(100, Math.max(1, query.perPage ?? 24));
  const offset = (page - 1) * perPage;

  try {
    const conditions = [eq(products.status, "active")];

    if (query.category && query.category !== "All" && query.category !== "all") {
      if (query.category === "new") {
        // Recent active catalog slice
      } else if (query.category === "bestsellers") {
        conditions.push(eq(products.featured, true));
      } else {
        conditions.push(eq(products.category, query.category));
      }
    }

    if (query.fragranceFamily) {
      conditions.push(eq(products.fragranceFamily, query.fragranceFamily));
    }
    if (query.featured !== undefined) {
      conditions.push(eq(products.featured, query.featured));
    }
    if (query.minPrice !== undefined && Number.isFinite(query.minPrice)) {
      conditions.push(gte(products.price, String(query.minPrice)));
    }
    if (query.maxPrice !== undefined && Number.isFinite(query.maxPrice)) {
      conditions.push(lte(products.price, String(query.maxPrice)));
    }
    if (query.search?.trim()) {
      const pattern = `%${query.search.trim()}%`;
      conditions.push(
        or(
          ilike(products.name, pattern),
          ilike(products.subtitle, pattern),
          ilike(products.category, pattern),
          ilike(products.fragranceFamily, pattern),
        )!,
      );
    }

    if (query.collection?.trim()) {
      const [col] = await db
        .select({ id: collections.id })
        .from(collections)
        .where(eq(collections.slug, query.collection.trim()))
        .limit(1);
      if (!col) return { items: [], total: 0 };

      const linked = await db
        .select({ productId: productCollections.productId })
        .from(productCollections)
        .where(eq(productCollections.collectionId, col.id));
      const ids = linked.map((r) => r.productId);
      if (ids.length === 0) return { items: [], total: 0 };
      conditions.push(inArray(products.id, ids));
    }

    const whereClause = and(...conditions);

    const [{ total }] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(products)
      .where(whereClause);

    const orderByClause =
      query.sort === "price-asc"
        ? asc(products.price)
        : query.sort === "price-desc"
          ? desc(products.price)
          : query.sort === "name-asc"
            ? asc(products.name)
            : query.sort === "name-desc"
              ? desc(products.name)
              : desc(products.createdAt);

    const rows = await db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.featured), orderByClause)
      .limit(perPage)
      .offset(offset);

    if (rows.length === 0) return { items: [], total };

    const productIds = rows.map((r) => r.id);
    const [imagesRows, variantsRows] = await Promise.all([
      db
        .select()
        .from(productImages)
        .where(inArray(productImages.productId, productIds))
        .orderBy(desc(productImages.isPrimary), asc(productImages.position)),
      db
        .select()
        .from(productVariants)
        .where(inArray(productVariants.productId, productIds))
        .orderBy(asc(productVariants.price)),
    ]);

    const firstImageByProduct = new Map<string, string>();
    for (const img of imagesRows) {
      if (!firstImageByProduct.has(img.productId)) {
        firstImageByProduct.set(img.productId, img.url);
      }
    }

    const firstVariantByProduct = new Map<string, typeof productVariants.$inferSelect>();
    for (const v of variantsRows) {
      if (!firstVariantByProduct.has(v.productId)) {
        firstVariantByProduct.set(v.productId, v);
      }
    }

    const items: PublicProductSummary[] = rows.map((row) => {
      const v = firstVariantByProduct.get(row.id);
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        subtitle: row.subtitle ?? row.shortDescription ?? "",
        shortDescription: row.shortDescription ?? "",
        price: Number(v ? v.price : row.price),
        compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : null,
        category: row.category ?? "Unisex",
        fragranceFamily: row.fragranceFamily,
        size: v?.name ?? (row.volumeMl ? `${row.volumeMl}ml` : "50ml"),
        image: firstImageByProduct.get(row.id) ?? "/images/product-essence.jpg",
        featured: row.featured,
      };
    });

    return { items, total };
  } catch {
    return { items: [], total: 0 };
  }
}

export async function getPublicProductBySlug(slug: string): Promise<PublicProductDetail | null> {
  const db = getDb();
  if (!db) return null;

  try {
    const [row] = await db
      .select()
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.status, "active")))
      .limit(1);

    if (!row) return null;

    const [imagesRows, variantsRows] = await Promise.all([
      db
        .select()
        .from(productImages)
        .where(eq(productImages.productId, row.id))
        .orderBy(desc(productImages.isPrimary), asc(productImages.position)),
      db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, row.id))
        .orderBy(asc(productVariants.price)),
    ]);

    const mappedVariants = variantsRows.map((v) => ({
      id: v.id,
      name: v.name,
      sku: v.sku,
      price: Number(v.price),
      compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
      quantity: v.quantity,
      volumeMl: v.volumeMl,
    }));

    const firstVariant = mappedVariants[0];

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle ?? row.shortDescription ?? "",
      shortDescription: row.shortDescription ?? "",
      description: row.description ?? "",
      price: firstVariant ? firstVariant.price : Number(row.price),
      compareAtPrice: row.compareAtPrice ? Number(row.compareAtPrice) : null,
      category: row.category ?? "Unisex",
      fragranceFamily: row.fragranceFamily,
      concentration: row.concentration,
      volumeMl: row.volumeMl,
      size: firstVariant?.name ?? (row.volumeMl ? `${row.volumeMl}ml` : "50ml"),
      image: imagesRows[0]?.url ?? "/images/product-essence.jpg",
      featured: row.featured,
      notes: {
        top: row.topNotes ?? [],
        heart: row.heartNotes ?? [],
        base: row.baseNotes ?? [],
      },
      images: imagesRows.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText,
        isPrimary: img.isPrimary,
      })),
      variants: mappedVariants,
    };
  } catch {
    return null;
  }
}

export async function getPublicCollections(sort = "featured"): Promise<PublicCollectionItem[]> {
  const db = getDb();
  if (!db) return [];

  try {
    const orderBy =
      sort === "name-asc"
        ? asc(collections.name)
        : sort === "name-desc"
          ? desc(collections.name)
          : asc(collections.sortOrder);

    const rows = await db
      .select()
      .from(collections)
      .where(eq(collections.status, "active"))
      .orderBy(orderBy);

    if (rows.length === 0) return [];

    const countsRows = await db
      .select({
        collectionId: productCollections.collectionId,
        count: sql<number>`count(*)::int`,
      })
      .from(productCollections)
      .where(inArray(productCollections.collectionId, rows.map((r) => r.id)))
      .groupBy(productCollections.collectionId);

    const countMap = new Map(countsRows.map((c) => [c.collectionId, c.count]));

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description ?? "",
      image: row.imageUrl ?? "/images/product-midnight.jpg",
      isFeatured: row.isFeatured,
      sortOrder: row.sortOrder,
      productCount: countMap.get(row.id) ?? 0,
    }));
  } catch {
    return [];
  }
}

export async function getPublishedContentPage(slug: string) {
  const db = getDb();
  if (db) {
    try {
      const [row] = await db
        .select()
        .from(contentPages)
        .where(and(eq(contentPages.slug, slug), eq(contentPages.status, "published")))
        .limit(1);
      if (row) {
        return {
          slug: row.slug,
          title: row.title,
          content: row.content ?? "",
          metaTitle: row.metaTitle ?? "",
          metaDescription: row.metaDescription ?? "",
        };
      }
    } catch {
      // Fall through to SiteConfig contentPages
    }
  }

  const config = await getServerSiteConfig();
  const page = config.contentPages.find((p) => p.slug === slug && p.published);
  return page ?? null;
}
