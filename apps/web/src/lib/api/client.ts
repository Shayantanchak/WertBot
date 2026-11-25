import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ApiErrorSchema, AuthResponseSchema, type ApiError, type AuthResponse } from '@wertbot/contracts';
import { env } from '../env';

/**
 * Access token lives in memory only (not localStorage), so XSS can't read a long-lived token.
 * On a page reload we call /auth/refresh, which uses the httpOnly cookie to mint a new one.
 */
let accessToken: string | null = null;
const listeners = new Set<(token: string | null) => void>();

export function getAccessToken(): string | null {
  return accessToken;
}
export function setAccessToken(token: string | null): void {
  accessToken = token;
  listeners.forEach((l) => l(token));
}
/** Lets the realtime socket reconnect with a fresh token after a refresh or logout. */
export function onAccessTokenChange(listener: (token: string | null) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const api = axios.create({
  baseURL: `${env.apiUrl}/v1`,
  withCredentials: true, // sends the refresh cookie to /v1/auth/*
  timeout: 15_000,
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

// One refresh at a time, however many requests fail with 401 together.
let refreshing: Promise<AuthResponse> | null = null;

export function refreshSession(): Promise<AuthResponse> {
  refreshing ??= api
    .post('/auth/refresh')
    .then((res) => {
      const session = AuthResponseSchema.parse(res.data);
      setAccessToken(session.accessToken);
      return session;
    })
    .catch((error: unknown) => {
      setAccessToken(null);
      throw error;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };
const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthCall = AUTH_PATHS.some((p) => original?.url?.includes(p));
    if (error.response?.status === 401 && original && !original._retried && !isAuthCall) {
      original._retried = true;
      try {
        await refreshSession();
        return api(original);
      } catch {
        // fall through: the caller sees the original 401 and can route to sign-in
      }
    }
    throw error;
  },
);

/** Turn any thrown error into the shared ApiError shape for toasts and forms. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    const parsed = ApiErrorSchema.safeParse(error.response?.data);
    if (parsed.success) return parsed.data;
    if (!error.response) {
      return { statusCode: 0, error: 'Network', message: 'You appear to be offline. Check your connection.' };
    }
    return { statusCode: error.response.status, error: 'Error', message: error.message };
  }
  return { statusCode: 0, error: 'Error', message: 'Something went wrong. Please try again.' };
}
