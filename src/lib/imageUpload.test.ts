import { describe, expect, it } from "bun:test";
import {
  buildSupabaseStorageHeaders,
  detectImageType,
} from "@/lib/imageUpload";

describe("imageUpload validation and Supabase auth headers", () => {
  it("detects valid JPEG, PNG, and WebP magic bytes", () => {
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0,
    ]);
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
    ]);

    expect(detectImageType(jpeg)).toEqual({ mime: "image/jpeg", ext: "jpg" });
    expect(detectImageType(png)).toEqual({ mime: "image/png", ext: "png" });
    expect(detectImageType(webp)).toEqual({ mime: "image/webp", ext: "webp" });
  });

  it("rejects spoofed HTML, SVG, and truncated payloads", () => {
    const html = new TextEncoder().encode(
      "<html><script>alert(1)</script></html>"
    );
    const svg = new TextEncoder().encode(
      '<svg xmlns="http://www.w3.org/2000/svg"></svg>'
    );
    const short = new Uint8Array([0xff, 0xd8, 0xff]);

    expect(detectImageType(html)).toBeNull();
    expect(detectImageType(svg)).toBeNull();
    expect(detectImageType(short)).toBeNull();
  });

  it("omits Authorization header for sb_secret_ keys and includes it for legacy JWTs", () => {
    const secretHeaders = buildSupabaseStorageHeaders(
      "sb_secret_dummy",
      "image/webp"
    );
    expect(secretHeaders.get("apikey")).toBe("sb_secret_dummy");
    expect(secretHeaders.get("Authorization")).toBeNull();

    const jwtHeaders = buildSupabaseStorageHeaders(
      "eyJ.dummy.jwt",
      "image/png"
    );
    expect(jwtHeaders.get("apikey")).toBe("eyJ.dummy.jwt");
    expect(jwtHeaders.get("Authorization")).toBe("Bearer eyJ.dummy.jwt");
  });
});
