import { and, eq, ilike, or } from "drizzle-orm";
import { NextRequest } from "next/server";
import { collections, getDb } from "@/db";
import { handleApiError, ok } from "@/lib/api";
import { getPublicProducts } from "@/lib/catalogServer";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const q = (sp.get("q") ?? "").trim();
    const type = sp.get("type") ?? "all";
    const limit = Math.min(50, Math.max(1, Number(sp.get("limit") ?? "12") || 12));

    const results: {
      products: Awaited<ReturnType<typeof getPublicProducts>>["items"];
      collections: Array<{ id: string; slug: string; name: string; image: string }>;
    } = {
      products: [],
      collections: [],
    };

    if (type === "all" || type === "products") {
      const { items } = await getPublicProducts({ search: q || undefined, perPage: limit });
      results.products = items;
    }

    if (type === "all" || type === "collections") {
      const db = getDb();
      if (db) {
        const whereClause = q
          ? and(
              eq(collections.status, "active"),
              or(ilike(collections.name, `%${q}%`), ilike(collections.description, `%${q}%`)),
            )
          : eq(collections.status, "active");

        const colRows = await db.select().from(collections).where(whereClause).limit(limit);
        results.collections = colRows.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          image: c.imageUrl ?? "/images/product-midnight.jpg",
        }));
      }
    }

    return ok(results);
  } catch (error) {
    return handleApiError(error);
  }
}
