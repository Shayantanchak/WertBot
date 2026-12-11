import { createHash, randomBytes } from 'node:crypto';

/** 256 bits of randomness, URL-safe. This raw value only ever lives in the httpOnly cookie. */
export function generateRefreshToken(): string {
  return randomBytes(32).toString('base64url');
}

/** What we store and look up. A DB leak does not leak usable tokens. */
export function hashRefreshToken(raw: string): string {
  return createHash('sha256').update(raw, 'utf8').digest('hex');
}
