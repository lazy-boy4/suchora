import { describe, expect, it } from "bun:test";
import { NextRequest } from "next/server";
import { assertAllowedOrigin, getClientIp } from "@/lib/api";

describe("api security helpers", () => {
  it("prefers platform IP headers and falls back to rightmost x-forwarded-for IP", () => {
    const reqPlatform = new NextRequest("https://suchora.com/api/auth/login", {
      headers: {
        "x-forwarded-for": "1.1.1.1, 2.2.2.2",
        "x-vercel-forwarded-for": "9.9.9.9",
      },
    });
    expect(getClientIp(reqPlatform)).toBe("9.9.9.9");

    const reqSpoofed = new NextRequest("https://suchora.com/api/auth/login", {
      headers: {
        "x-forwarded-for": "spoofed-client-ip, 203.0.113.10",
      },
    });
    expect(getClientIp(reqSpoofed)).toBe("203.0.113.10");
  });

  it("blocks cross-origin and http downgrade requests in production", () => {
    const prevEnv = process.env.NODE_ENV;
    const prevSite = process.env.NEXT_PUBLIC_SITE_URL;
    const prevCors = process.env.CORS_ORIGIN;
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    process.env.NEXT_PUBLIC_SITE_URL = "https://suchora.com";
    delete process.env.CORS_ORIGIN;

    try {
      const okReq = new NextRequest("https://suchora.com/api/orders", {
        headers: { host: "suchora.com", origin: "https://suchora.com" },
      });
      expect(assertAllowedOrigin(okReq)).toBeNull();

      const httpDowngrade = new NextRequest("https://suchora.com/api/orders", {
        headers: { host: "suchora.com", origin: "http://suchora.com" },
      });
      expect(assertAllowedOrigin(httpDowngrade)?.status).toBe(403);

      const evilHost = new NextRequest("https://evil.example/api/orders", {
        headers: { host: "evil.example", origin: "https://evil.example" },
      });
      expect(assertAllowedOrigin(evilHost)?.status).toBe(403);
    } finally {
      (process.env as Record<string, string | undefined>).NODE_ENV = prevEnv;
      if (prevSite !== undefined) process.env.NEXT_PUBLIC_SITE_URL = prevSite;
      else delete process.env.NEXT_PUBLIC_SITE_URL;
      if (prevCors !== undefined) process.env.CORS_ORIGIN = prevCors;
      else delete process.env.CORS_ORIGIN;
    }
  });
});
