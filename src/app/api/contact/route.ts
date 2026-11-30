import { NextRequest } from "next/server";
import { contactMessages, requireDb } from "@/db";
import {
  assertAllowedOrigin,
  fail,
  getClientIp,
  handleApiError,
  ok,
} from "@/lib/api";
import { sendTransactionalEmail } from "@/lib/email";
import { checkRateLimit, rateLimitExceededResponse } from "@/lib/rateLimit";
import { contactSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const originError = assertAllowedOrigin(request);
  if (originError) return originError;

  const ip = getClientIp(request);
  const limit = checkRateLimit(`contact:${ip}`, {
    limit: 10,
    windowMs: 15 * 60_000,
  });
  if (!limit.allowed) return rateLimitExceededResponse(limit.retryAfterSec);

  try {
    const db = requireDb();
    const raw = await request.json().catch(() => null);
    if (!raw || typeof raw !== "object") {
      return fail("INVALID_BODY", "Request body must be valid JSON.", 400);
    }

    const parsed = contactSchema.parse(raw);

    const [created] = await db
      .insert(contactMessages)
      .values({
        name: parsed.name,
        email: parsed.email.toLowerCase(),
        subject: parsed.subject,
        message: parsed.message,
      })
      .returning({ id: contactMessages.id });

    await sendTransactionalEmail({
      to: process.env.SMTP_FROM || "concierge@suchora.com",
      subject: `[Contact] ${parsed.subject}`,
      text: `From: ${parsed.name} <${parsed.email}>\n\n${parsed.message}`,
    });

    return ok({ id: created.id, received: true }, undefined, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
