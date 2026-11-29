import { NextRequest } from "next/server";
import { assertAllowedOrigin, fail, handleApiError, ok } from "@/lib/api";
import {
  checkoutDraftSchema,
  readCheckoutShippingDraft,
  setCheckoutShippingCookie,
  signCheckoutShippingDraft,
} from "@/lib/checkoutSession";

export async function GET(request: NextRequest) {
  try {
    const draft = await readCheckoutShippingDraft(request);
    return ok({ shipping: draft });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  try {
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const draft = checkoutDraftSchema.parse(raw);
    const token = await signCheckoutShippingDraft(draft);
    const response = ok({ shipping: draft });
    setCheckoutShippingCookie(response, token);
    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
