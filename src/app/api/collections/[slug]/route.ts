import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { collections, getDb } from "@/db";
import { fail, handleApiError, ok } from "@/lib/api";
import { getPublicProducts } from "@/lib/catalogServer";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const db = getDb();
    if (!db) return fail("NOT_FOUND", "Collection not found.", 404);

    const [collection] = await db
      .select()
      .from(collections)
      .where(eq(collections.slug, slug))
      .limit(1);

    if (!collection || collection.status !== "active") {
      return fail("NOT_FOUND", "Collection not found.", 404);
    }

    const { items } = await getPublicProducts({ collection: slug, perPage: 100 });
    return ok({
      collection: {
        id: collection.id,
        slug: collection.slug,
        name: collection.name,
        description: collection.description ?? "",
        image: collection.imageUrl ?? "/images/product-midnight.jpg",
      },
      products: items,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
