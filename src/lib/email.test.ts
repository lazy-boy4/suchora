import { afterEach, describe, expect, it } from "bun:test";
import { sendTransactionalEmail } from "@/lib/email";

const originalFetch = globalThis.fetch;
const originalKey = process.env.RESEND_API_KEY;
const originalFrom = process.env.EMAIL_FROM;

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalKey !== undefined) process.env.RESEND_API_KEY = originalKey;
  else delete process.env.RESEND_API_KEY;
  if (originalFrom !== undefined) process.env.EMAIL_FROM = originalFrom;
  else delete process.env.EMAIL_FROM;
});

describe("sendTransactionalEmail (Resend)", () => {
  it("returns sent: false when RESEND_API_KEY is unset", async () => {
    delete process.env.RESEND_API_KEY;
    const result = await sendTransactionalEmail({
      to: "user@example.com",
      subject: "Test",
      text: "Hello",
    });
    expect(result).toEqual({ sent: false });
  });

  it("posts formatted payload to Resend API with bearer key", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    process.env.EMAIL_FROM = "Suchora <concierge@suchora.com>";

    let capturedUrl = "";
    let capturedAuth = "";
    let capturedBody: Record<string, unknown> = {};

    globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
      capturedUrl = String(url);
      const headers = new Headers(init?.headers);
      capturedAuth = headers.get("Authorization") ?? "";
      capturedBody = JSON.parse(String(init?.body ?? "{}")) as Record<
        string,
        unknown
      >;
      return new Response(JSON.stringify({ id: "em_123" }), { status: 200 });
    }) as unknown as typeof fetch;

    const result = await sendTransactionalEmail({
      to: "buyer@example.com",
      subject: "Order confirmed",
      text: "Thanks!",
    });

    expect(result).toEqual({ sent: true });
    expect(capturedUrl).toBe("https://api.resend.com/emails");
    expect(capturedAuth).toBe("Bearer re_test_key");
    expect(capturedBody).toEqual({
      from: "Suchora <concierge@suchora.com>",
      to: ["buyer@example.com"],
      subject: "Order confirmed",
      text: "Thanks!",
    });
  });

  it("returns sent: false on non-2xx Resend response", async () => {
    process.env.RESEND_API_KEY = "re_test_key";
    globalThis.fetch = (async () =>
      new Response("Unauthorized", { status: 403 })) as unknown as typeof fetch;

    const result = await sendTransactionalEmail({
      to: "buyer@example.com",
      subject: "Reset",
      text: "Link",
    });
    expect(result).toEqual({ sent: false });
  });
});
