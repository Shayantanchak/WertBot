import {
  AuthResponseSchema,
  type AuthResponse,
  type LoginRequest,
  type RegisterRequest,
  type User,
  UserSchema,
} from '@wertbot/contracts';
import { api, refreshSession, setAccessToken } from './client';

// Every response is parsed against the shared contract: if the API drifts, we find out here,
// with a clear error, instead of three components later with `undefined`.

export async function register(body: RegisterRequest): Promise<AuthResponse> {
  const session = AuthResponseSchema.parse((await api.post('/auth/register', body)).data);
  setAccessToken(session.accessToken);
  return session;
}

export async function login(body: LoginRequest): Promise<AuthResponse> {
  const session = AuthResponseSchema.parse((await api.post('/auth/login', body)).data);
  setAccessToken(session.accessToken);
  return session;
}

export async function logout(): Promise<void> {
  try {
    await api.post('/auth/logout');
  } finally {
    setAccessToken(null);
  }
}

export async function me(): Promise<User> {
  return UserSchema.parse((await api.get('/auth/me')).data);
}

/** Call once on app start: restores the session from the refresh cookie if there is one. */
export async function restoreSession(): Promise<User | null> {
  try {
    return (await refreshSession()).user;
  } catch {
    return null;
  }
}
