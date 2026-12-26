import crypto from "node:crypto";

const ENC_PREFIX = "enc:v1:";
const GCM_IV_LENGTH = 12;
const GCM_AUTH_TAG_LENGTH = 16;
const NON_SECRET_KEYS = new Set([
  "username",
  "merchantId",
  "storeId",
  "baseUrl",
  "mode",
]);

let devKey: Buffer | null = null;

function getEncryptionKey(): Buffer {
  const dedicated = process.env.SETTINGS_ENCRYPTION_KEY?.trim();
  const baseSecret = dedicated || process.env.JWT_SECRET?.trim();

  if (baseSecret && baseSecret.length >= 16) {
    return crypto
      .createHmac("sha256", baseSecret)
      .update("suchora:settings-encryption:v1")
      .digest();
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Missing SETTINGS_ENCRYPTION_KEY or JWT_SECRET for encrypting credentials."
    );
  }

  if (!devKey) {
    devKey = crypto.randomBytes(32);
  }
  return devKey;
}

export function encryptSecret(plaintext: string): string {
  if (!plaintext || plaintext.startsWith(ENC_PREFIX)) return plaintext;
  const iv = crypto.randomBytes(GCM_IV_LENGTH);
  const cipher = crypto.createCipheriv("aes-256-gcm", getEncryptionKey(), iv, {
    authTagLength: GCM_AUTH_TAG_LENGTH,
  });
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${ENC_PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${encrypted.toString("base64url")}`;
}

export function decryptSecret(stored: string): string {
  if (!stored || !stored.startsWith(ENC_PREFIX)) return stored;
  const parts = stored.slice(ENC_PREFIX.length).split(":");
  if (parts.length !== 3) {
    throw new Error("Malformed encrypted credential payload.");
  }
  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, "base64url");
  const tag = Buffer.from(tagB64, "base64url");
  if (iv.length !== GCM_IV_LENGTH || tag.length !== GCM_AUTH_TAG_LENGTH) {
    throw new Error("Invalid encrypted credential parameters.");
  }
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    iv,
    { authTagLength: GCM_AUTH_TAG_LENGTH }
  );
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64url")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function encryptCredentialRecord(
  creds: Record<string, string> | undefined
): Record<string, string> {
  if (!creds) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(creds)) {
    out[k] = !v || NON_SECRET_KEYS.has(k) ? v : encryptSecret(v);
  }
  return out;
}

export function maskCredentialRecord(
  creds: Record<string, string> | undefined
): Record<string, string> {
  if (!creds) return {};
  const masked: Record<string, string> = {};
  for (const [k, v] of Object.entries(creds)) {
    if (!v) {
      masked[k] = "";
    } else if (NON_SECRET_KEYS.has(k)) {
      masked[k] = v;
    } else {
      let plain = v;
      if (v.startsWith(ENC_PREFIX)) {
        try {
          plain = decryptSecret(v);
        } catch {
          masked[k] = "••••";
          continue;
        }
      }
      masked[k] = plain.length > 4 ? `••••${plain.slice(-4)}` : "••••";
    }
  }
  return masked;
}
