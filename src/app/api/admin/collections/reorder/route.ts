import { eq } from "drizzle-orm";
import { revalidateTag } from "next/cache";
import { NextRequest } from "next/server";
import { z } from "zod";
import { collections, requireDb } from "@/db";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const reorderSchema = z.object({
  orderedIds: z.array(z.string().uuid()).min(1),
});

export async function PATCH(request: NextRequest) {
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

    const { orderedIds } = reorderSchema.parse(raw);

    await db.transaction(async (tx) => {
      for (let i = 0; i < orderedIds.length; i++) {
        await tx
          .update(collections)
          .set({ sortOrder: i, updatedAt: new Date() })
          .where(eq(collections.id, orderedIds[i]));
      }
    });

    revalidateTag("catalog", { expire: 0 });
    return ok({ reordered: true });
  } catch (error) {
    return handleApiError(error);
  }
}
