import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";

const HASH_FORMAT = /^scrypt:32768:8:1:[a-f0-9]{32}:[a-f0-9]{128}$/;

function derive(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export function isPasswordHash(value: string): boolean {
  return HASH_FORMAT.test(value);
}

export async function createPasswordHash(password: string): Promise<string> {
  if (password.length < 8 || password.length > 256 || /[\r\n\0]/.test(password)) {
    throw new Error("Password harus berisi 8 sampai 256 karakter tanpa baris baru.");
  }
  const salt = randomBytes(16).toString("hex");
  return `scrypt:32768:8:1:${salt}:${(await derive(password, salt)).toString("hex")}`;
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!isPasswordHash(hash) || !password || password.length > 256) return false;
  const parts = hash.split(":");
  return timingSafeEqual(await derive(password, parts[4]), Buffer.from(parts[5], "hex"));
}

export function tokenHash(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export const passwordVersion = tokenHash;

export function sessionIsActive(session: {
  createdAt: number;
  lastSeenAt: number;
  expiresAt: number;
  passwordVersion: string;
}, version: string, now = Date.now()): boolean {
  return session.passwordVersion === version
    && Number.isFinite(session.createdAt) && Number.isFinite(session.lastSeenAt)
    && Number.isFinite(session.expiresAt)
    && session.createdAt <= now && session.lastSeenAt <= now
    && now - session.createdAt < 8 * 60 * 60 * 1000
    && now - session.lastSeenAt < 30 * 60 * 1000
    && now < session.expiresAt;
}

export function isSameOrigin(origin: string | null, configured: string): boolean {
  try {
    return !!origin && new URL(configured).origin === configured && origin === configured;
  } catch {
    return false;
  }
}
