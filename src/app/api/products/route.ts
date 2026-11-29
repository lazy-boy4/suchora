import { NextRequest } from "next/server";
import { buildMeta, handleApiError, ok, parsePagination } from "@/lib/api";
import { getPublicProducts } from "@/lib/catalogServer";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const { page, perPage } = parsePagination(sp, 20);
    const minRaw = sp.get("min_price") ?? sp.get("min");
    const maxRaw = sp.get("max_price") ?? sp.get("max");

    const { items, total } = await getPublicProducts({
      page,
      perPage,
      category: sp.get("category") ?? undefined,
      collection: sp.get("collection") ?? undefined,
      fragranceFamily: sp.get("fragrance_family") ?? undefined,
      minPrice: minRaw !== null ? Number(minRaw) : undefined,
      maxPrice: maxRaw !== null ? Number(maxRaw) : undefined,
      sort: sp.get("sort") ?? undefined,
      search: sp.get("search") ?? undefined,
      featured: sp.get("featured") === "true" ? true : undefined,
    });

    return ok({ products: items }, buildMeta(page, perPage, total));
  } catch (error) {
    return handleApiError(error);
  }
}
