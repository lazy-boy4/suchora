import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { shippingSchema, type ShippingFormData } from "@/lib/validations";

export const CHECKOUT_SHIPPING_COOKIE = "suchora_checkout_shipping";

export const checkoutDraftSchema = shippingSchema.extend({
  shippingZoneId: z.string().max(100).optional(),
  discountCode: z.string().trim().max(50).optional(),
});

export type CheckoutShippingDraft = z.infer<typeof checkoutDraftSchema>;

let devCheckoutSecret: Uint8Array | null = null;

function getCheckoutSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) {
    return new TextEncoder().encode(secret);
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing JWT_SECRET for checkout session signing.");
  }
  if (!devCheckoutSecret) {
    devCheckoutSecret = crypto.randomBytes(32);
  }
  return devCheckoutSecret;
}

export async function signCheckoutShippingDraft(
  draft: CheckoutShippingDraft
): Promise<string> {
  const validated = checkoutDraftSchema.parse(draft);
  return new SignJWT({ draft: validated, type: "checkout_shipping" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("2h")
    .sign(getCheckoutSecret());
}

export async function verifyCheckoutShippingDraft(
  token: string | undefined
): Promise<CheckoutShippingDraft | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getCheckoutSecret());
    if (payload.type !== "checkout_shipping") return null;
    const parsed = checkoutDraftSchema.safeParse(payload.draft);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export async function readCheckoutShippingDraft(
  request?: NextRequest
): Promise<CheckoutShippingDraft | null> {
  let raw: string | undefined;
  if (request) {
    raw = request.cookies.get(CHECKOUT_SHIPPING_COOKIE)?.value;
  } else {
    const cookieStore = await cookies();
    raw = cookieStore.get(CHECKOUT_SHIPPING_COOKIE)?.value;
  }
  return verifyCheckoutShippingDraft(raw);
}

export function setCheckoutShippingCookie(
  response: NextResponse,
  signedToken: string
): void {
  response.cookies.set(CHECKOUT_SHIPPING_COOKIE, signedToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 2 * 60 * 60,
  });
}

export function clearCheckoutShippingCookie(response: NextResponse): void {
  response.cookies.delete(CHECKOUT_SHIPPING_COOKIE);
}

export function toShippingAddressJson(
  draft: ShippingFormData
): Record<string, string> {
  return {
    email: draft.email,
    firstName: draft.firstName,
    lastName: draft.lastName,
    address: draft.address,
    apartment: draft.apartment ?? "",
    city: draft.city,
    zipCode: draft.zipCode,
    country: draft.country,
    phone: draft.phone ?? "",
  };
}
