import { describe, expect, it } from "bun:test";
import {
  decryptSecret,
  encryptCredentialRecord,
  encryptSecret,
  maskCredentialRecord,
} from "@/lib/secretCrypto";

describe("secretCrypto credential encryption and masking", () => {
  it("round-trips AES-256-GCM encryption and rejects tampered or truncated tags", () => {
    const cipher = encryptSecret("super-secret-token-1234");
    expect(cipher.startsWith("enc:v1:")).toBe(true);
    expect(cipher).not.toContain("super-secret");
    expect(decryptSecret(cipher)).toBe("super-secret-token-1234");

    const parts = cipher.split(":");
    const tampered = `${parts[0]}:${parts[1]}:${parts[2]}:${parts[3]}:AAAA`;
    expect(() => decryptSecret(tampered)).toThrow();

    const shortTag = Buffer.alloc(8).toString("base64url");
    const truncated = `${parts[0]}:${parts[1]}:${parts[2]}:${shortTag}:${parts[4]}`;
    expect(() => decryptSecret(truncated)).toThrow();
  });

  it("encrypts all non-allowlisted keys and masks tokens/apiToken/authorization", () => {
    const encrypted = encryptCredentialRecord({
      username: "merchant_user",
      apiToken: "tok_live_987654",
      authorization: "bearer_xyz_4321",
      emptyField: "",
    });

    expect(encrypted.username).toBe("merchant_user");
    expect(encrypted.apiToken.startsWith("enc:v1:")).toBe(true);
    expect(encrypted.authorization.startsWith("enc:v1:")).toBe(true);
    expect(encrypted.emptyField).toBe("");

    const masked = maskCredentialRecord(encrypted);
    expect(masked.username).toBe("merchant_user");
    expect(masked.apiToken).toBe("••••7654");
    expect(masked.authorization).toBe("••••4321");
    expect(masked.emptyField).toBe("");
  });
});
