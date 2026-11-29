import { NextRequest } from "next/server";
import { fail, handleApiError, ok } from "@/lib/api";
import { getPublishedContentPage } from "@/lib/catalogServer";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const page = await getPublishedContentPage(slug);
    if (!page) {
      return fail("NOT_FOUND", "Page not found.", 404);
    }
    return ok({ page });
  } catch (error) {
    return handleApiError(error);
  }
}
