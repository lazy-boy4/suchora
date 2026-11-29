import { beforeEach, describe, expect, it } from "bun:test";
import {
  BCRYPT_COST,
  hashPassword,
  pickHighestRole,
  signAccessToken,
  signOrderReceiptToken,
  verifyAccessToken,
  verifyOrderReceiptToken,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, resetRateLimitsForTests } from "@/lib/rateLimit";

describe("auth tokens, passwords, roles, and rate limiting", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it("signs and verifies access JWTs with role claims", async () => {
    const token = await signAccessToken("user-123", "manager");
    const claims = await verifyAccessToken(token);
    expect(claims).toEqual({ userId: "user-123", role: "manager" });
    expect(await verifyAccessToken("tampered.token.value")).toBeNull();
  });

  it("signs and verifies guest order receipt tokens", async () => {
    const token = await signOrderReceiptToken("order-999", "Guest@Example.com");
    const claims = await verifyOrderReceiptToken(token);
    expect(claims).toEqual({ orderId: "order-999", email: "guest@example.com" });
  });

  it("hashes and verifies passwords with cost >= 12", async () => {
    expect(BCRYPT_COST).toBeGreaterThanOrEqual(12);
    const hash = await hashPassword("S3cur3P@ssw0rd!");
    expect(hash.startsWith("$2")).toBe(true);
    expect(await verifyPassword("S3cur3P@ssw0rd!", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("picks highest privileged role", () => {
    expect(pickHighestRole(["customer", "staff"])).toBe("staff");
    expect(pickHighestRole(["staff", "owner", "manager"])).toBe("owner");
    expect(pickHighestRole([])).toBe("customer");
  });

  it("enforces sliding/fixed window rate limits", () => {
    const t0 = 1_700_000_000_000;
    expect(checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000 }, t0).allowed).toBe(true);
    expect(checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000 }, t0 + 1000).allowed).toBe(true);
    const blocked = checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000 }, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    const reset = checkRateLimit("login:1.2.3.4", { limit: 2, windowMs: 60_000 }, t0 + 61_000);
    expect(reset.allowed).toBe(true);
  });
});
