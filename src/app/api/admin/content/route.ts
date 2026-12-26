import { asc, eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import { contentPages, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const updateContentSchema = z.object({
  slug: z.string().trim().min(1).max(255),
  title: z.string().trim().min(1).max(255),
  content: z.string(),
  metaTitle: z.string().max(60).optional().nullable(),
  metaDescription: z.string().max(160).optional().nullable(),
  status: z.enum(["draft", "published"]).default("published"),
});

export async function GET(request: NextRequest) {
  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager"]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const rows = await db
      .select()
      .from(contentPages)
      .orderBy(asc(contentPages.slug));
    return ok({ pages: rows });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { user, errorResponse } = await requireRole(request, [
      "owner",
      "manager",
    ]);
    if (errorResponse) return errorResponse;

    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = updateContentSchema.parse(raw);

    const [saved] = await db
      .insert(contentPages)
      .values({
        slug: parsed.slug,
        title: parsed.title,
        content: parsed.content,
        metaTitle: parsed.metaTitle ?? null,
        metaDescription: parsed.metaDescription ?? null,
        status: parsed.status,
        publishedAt: parsed.status === "published" ? new Date() : null,
        updatedBy: user.id,
      })
      .onConflictDoUpdate({
        target: contentPages.slug,
        set: {
          title: parsed.title,
          content: parsed.content,
          metaTitle: parsed.metaTitle ?? null,
          metaDescription: parsed.metaDescription ?? null,
          status: parsed.status,
          publishedAt: parsed.status === "published" ? new Date() : null,
          updatedBy: user.id,
          updatedAt: new Date(),
        },
      })
      .returning();

    const [verified] = await db
      .select()
      .from(contentPages)
      .where(eq(contentPages.id, saved.id))
      .limit(1);

    revalidateTag("catalog", { expire: 0 });
    revalidateTag("site-config", { expire: 0 });
    return ok({ page: verified ?? saved });
  } catch (error) {
    return handleApiError(error);
  }
}
