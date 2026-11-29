import { NextRequest } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api";
import { getPublicProductBySlug } from "@/lib/catalogServer";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const product = await getPublicProductBySlug(slug);
    if (!product) {
      return fail("NOT_FOUND", "Product not found.", 404);
    }
    return ok({ product });
  } catch (error) {
    return handleApiError(error);
  }
}
