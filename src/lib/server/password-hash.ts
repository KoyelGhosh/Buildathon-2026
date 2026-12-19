import "server-only";

import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const SALT_LENGTH = 16;
const MAXMEM = 64 * 1024 * 1024;

type ParsedPasswordHash = {
  N: number;
  r: number;
  p: number;
  salt: Buffer;
  hash: Buffer;
};

function decodeBase64Url(value: string): Buffer {
  return Buffer.from(value, "base64url");
}

function parsePasswordHash(stored: string): ParsedPasswordHash | null {
  const parts = stored.split("$");
  if (parts[0] !== "scrypt") return null;

  // Preferred format: scrypt$N$r$p$salt$hash
  if (parts.length === 6) {
    const N = Number(parts[1]);
    const r = Number(parts[2]);
    const p = Number(parts[3]);
    if (![N, r, p].every((value) => Number.isInteger(value) && value > 0)) return null;
    return { N, r, p, salt: decodeBase64Url(parts[4]), hash: decodeBase64Url(parts[5]) };
  }

  // Compatibility format: scrypt$salt$hash using the defaults above.
  if (parts.length === 3) {
    return {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      salt: decodeBase64Url(parts[1]),
      hash: decodeBase64Url(parts[2])
    };
  }

  return null;
}

/**
 * Convert a plaintext password into the salted scrypt hash format stored in
 * ADMIN_PASSWORD when it holds a scrypt$... value.
 */
export function hashPassword(password: string): string {
  if (!password) throw new Error("Password must not be empty.");
  const salt = randomBytes(SALT_LENGTH);
  const hash = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: MAXMEM
  });
  return [
    "scrypt",
    String(SCRYPT_N),
    String(SCRYPT_R),
    String(SCRYPT_P),
    salt.toString("base64url"),
    hash.toString("base64url")
  ].join("$");
}

/** Verify a plaintext password against a stored scrypt hash in constant time. */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parsed = parsePasswordHash(storedHash);
  if (!parsed || parsed.hash.length === 0) return false;
  try {
    const derived = scryptSync(password, parsed.salt, parsed.hash.length, {
      N: parsed.N,
      r: parsed.r,
      p: parsed.p,
      maxmem: MAXMEM
    });
    return timingSafeEqual(derived, parsed.hash);
  } catch {
    return false;
  }
}
