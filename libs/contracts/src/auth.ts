import { z } from 'zod';
import { IsoDateTimeSchema } from './common';

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(10, 'Use at least 10 characters').max(128, 'Use at most 128 characters');

export const RegisterRequestSchema = z.object({
  email,
  password,
  displayName: z.string().trim().min(1).max(80).optional(),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  displayName: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
});
export type User = z.infer<typeof UserSchema>;

/**
 * The refresh token is never in the body: it travels as an httpOnly cookie
 * scoped to /v1/auth. The access token lives only in memory on the client.
 */
export const AuthResponseSchema = z.object({
  accessToken: z.string(),
  expiresIn: z.number().int().positive(),
  user: UserSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

/** Claims inside the RS256 access token (verified by api and signals). */
export const AccessTokenClaimsSchema = z.object({
  sub: z.string().uuid(),
  email: z.string().email(),
  iss: z.string(),
  aud: z.union([z.string(), z.array(z.string())]),
  exp: z.number(),
  iat: z.number(),
});
export type AccessTokenClaims = z.infer<typeof AccessTokenClaimsSchema>;

export const REFRESH_COOKIE_NAME = 'wb_rt';
