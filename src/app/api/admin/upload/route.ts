import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { NextRequest } from "next/server";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, ["owner", "manager", "staff"]);
    if (errorResponse) return errorResponse;

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return fail("INVALID_UPLOAD", "Expected multipart form data.", 400);
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail("MISSING_FILE", "An image file is required.", 400);
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return fail("UNSUPPORTED_FILE_TYPE", "Only JPEG, PNG, and WebP images are supported.", 400);
    }
    if (file.size > MAX_BYTES) {
      return fail("FILE_TOO_LARGE", "Image must be 5MB or smaller.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // shortcut: writes uploaded images to public/uploads; upgrade to S3/Supabase Storage for stateless multi-instance deploys.
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await fs.mkdir(uploadDir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(uploadDir, filename), buffer);

    return ok({ url: `/uploads/${filename}` }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
