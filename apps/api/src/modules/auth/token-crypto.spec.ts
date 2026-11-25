import { generateRefreshToken, hashRefreshToken } from './token-crypto';

describe('refresh token crypto', () => {
  it('generates unique, URL-safe tokens', () => {
    const tokens = new Set(Array.from({ length: 1000 }, generateRefreshToken));
    expect(tokens.size).toBe(1000);
    for (const t of tokens) expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it('hashes deterministically to 64 hex chars', () => {
    expect(hashRefreshToken('abc')).toBe(hashRefreshToken('abc'));
    expect(hashRefreshToken('abc')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashRefreshToken('abc')).not.toBe(hashRefreshToken('abd'));
  });
});
