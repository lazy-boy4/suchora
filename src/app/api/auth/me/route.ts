import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api";
import { requireAuth } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { user, errorResponse } = await requireAuth(request);
    if (errorResponse) return errorResponse;
    return ok({ user });
  } catch (error) {
    return handleApiError(error);
  }
}
