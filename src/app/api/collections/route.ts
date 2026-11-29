import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api";
import { getPublicCollections } from "@/lib/catalogServer";

export async function GET(request: NextRequest) {
  try {
    const sort = request.nextUrl.searchParams.get("sort") ?? "featured";
    const collections = await getPublicCollections(sort);
    return ok({ collections });
  } catch (error) {
    return handleApiError(error);
  }
}
