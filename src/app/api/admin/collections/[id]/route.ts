import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { collections, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { collectionBodySchema } from "@/lib/validations";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const [row] = await db
      .select()
      .from(collections)
      .where(eq(collections.id, id))
      .limit(1);

    if (!row) {
      return fail("NOT_FOUND", "Collection not found.", 404);
    }

    return ok({
      collection: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description ?? "",
        imageUrl: row.imageUrl ?? "",
        status: row.status === "active" ? "active" : "draft",
        isFeatured: row.isFeatured,
        seoTitle: row.metaTitle ?? "",
        seoDescription: row.metaDescription ?? "",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = collectionBodySchema.partial().parse(raw);

    const [updated] = await db
      .update(collections)
      .set({
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.slug !== undefined ? { slug: parsed.slug } : {}),
        ...(parsed.description !== undefined
          ? { description: parsed.description }
          : {}),
        ...(parsed.imageUrl !== undefined ? { imageUrl: parsed.imageUrl } : {}),
        ...(parsed.status !== undefined ? { status: parsed.status } : {}),
        ...(parsed.isFeatured !== undefined
          ? { isFeatured: parsed.isFeatured }
          : {}),
        ...(parsed.seoTitle !== undefined
          ? { metaTitle: parsed.seoTitle }
          : {}),
        ...(parsed.seoDescription !== undefined
          ? { metaDescription: parsed.seoDescription }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(collections.id, id))
      .returning();

    if (!updated) {
      return fail("NOT_FOUND", "Collection not found.", 404);
    }

    revalidateTag("catalog", { expire: 0 });
    return ok({ collection: updated });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const { id } = await context.params;
    const db = requireDb();

    const deleted = await db
      .delete(collections)
      .where(eq(collections.id, id))
      .returning({ id: collections.id });

    if (deleted.length === 0) {
      return fail("NOT_FOUND", "Collection not found.", 404);
    }

    revalidateTag("catalog", { expire: 0 });
    return ok({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
