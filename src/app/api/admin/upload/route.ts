import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import {
  buildSupabaseStorageHeaders,
  detectImageType,
} from "@/lib/imageUpload";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB
const DEFAULT_BUCKET = "product-images";

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const { errorResponse } = await requireRole(request, [
      "owner",
      "manager",
      "staff",
    ]);
    if (errorResponse) return errorResponse;

    const supabaseUrl = process.env.SUPABASE_URL?.trim().replace(/\/$/, "");
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const bucket =
      process.env.SUPABASE_STORAGE_BUCKET?.trim() || DEFAULT_BUCKET;
    if (!supabaseUrl || !supabaseKey) {
      return fail(
        "STORAGE_NOT_CONFIGURED",
        "Supabase Storage environment variables are not configured.",
        503
      );
    }

    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return fail("INVALID_UPLOAD", "Expected multipart form data.", 400);
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
      return fail("MISSING_FILE", "An image file is required.", 400);
    }
    if (file.size === 0) {
      return fail("EMPTY_FILE", "Uploaded file is empty.", 400);
    }
    if (file.size > MAX_BYTES) {
      return fail("FILE_TOO_LARGE", "Image must be 5MB or smaller.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageType(buffer);
    if (!detected) {
      return fail(
        "UNSUPPORTED_FILE_TYPE",
        "Only valid JPEG, PNG, and WebP images are supported.",
        400
      );
    }

    const objectPath = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}.${detected.ext}`;
    const encodedBucket = encodeURIComponent(bucket);
    const uploadUrl = `${supabaseUrl}/storage/v1/object/${encodedBucket}/${objectPath}`;

    const uploadRes = await fetch(uploadUrl, {
      method: "POST",
      headers: buildSupabaseStorageHeaders(supabaseKey, detected.mime),
      body: buffer,
    });

    if (!uploadRes.ok) {
      const detail = await uploadRes.text().catch(() => "");
      console.error(
        `Supabase upload failed (${uploadRes.status}):`,
        detail.slice(0, 300)
      );
      return fail("UPLOAD_FAILED", "Failed to upload image to storage.", 502);
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${encodedBucket}/${objectPath}`;
    return ok({ url: publicUrl }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
