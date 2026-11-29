'use client';
import { PUBLIC_CONFIG } from '@/config/env';
import type { ApiEnvelope, ApiError, AuthTokens } from '@/types/api';
import { getAccessToken, getRefreshToken, useAuthStore } from './auth-store';

export class ApiFetchError extends Error {
  status: number;
  code: string;
  details?: unknown;
  requestId?: string;
  constructor(status: number, body: ApiError | { message?: string }) {
    const err = (body as ApiError).error;
    const message = err?.message ?? (body as { message?: string }).message ?? `HTTP ${status}`;
    super(message);
    this.status = status;
    this.code = err?.code ?? `HTTP_${status}`;
    this.details = err?.details;
    this.requestId = (body as ApiError).requestId;
  }
}

interface RequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  body?: unknown;
  headers?: Record<string, string>;
  /** Pass `true` to skip the auth header. Default: attach if available. */
  anonymous?: boolean;
  /** Pass a FormData directly; signals multipart. */
  formData?: FormData;
}

let refreshPromise: Promise<AuthTokens | null> | null = null;

async function refreshTokens(): Promise<AuthTokens | null> {
  const refresh = getRefreshToken();
  if (!refresh) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${PUBLIC_CONFIG.apiUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ refreshToken: refresh }),
        });
        if (!res.ok) throw new Error(`refresh ${res.status}`);
        const body = (await res.json()) as ApiEnvelope<AuthTokens>;
        useAuthStore.getState().setTokens(body.data);
        return body.data;
      } catch {
        useAuthStore.getState().clear();
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

async function doFetch<T>(path: string, options: RequestOptions, retry: boolean, binary = false): Promise<T> {
  const url = path.startsWith('http') ? path : `${PUBLIC_CONFIG.apiUrl}${path}`;
  const headers: Record<string, string> = { ...(options.headers ?? {}) };

  if (!options.anonymous) {
    const token = getAccessToken();
    if (token) headers.authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  const res = await fetch(url, {
    ...options,
    body,
    headers,
    credentials: 'omit',
  });

  if (res.status === 204) return undefined as T;
  if (res.ok && binary) return (await res.blob()) as T;

  let parsed: unknown;
  try {
    parsed = await res.json();
  } catch {
    parsed = { message: res.statusText };
  }

  if (!res.ok) {
    // Retry once on 401 with a rotating refresh token.
    if (res.status === 401 && retry && !options.anonymous && getRefreshToken()) {
      const rotated = await refreshTokens();
      if (rotated) return doFetch<T>(path, options, false, binary);
    }
    throw new ApiFetchError(res.status, parsed as ApiError);
  }

  // Unwrap the envelope when present; some streaming endpoints return raw bytes which
  // isn't the case for JSON endpoints we call via this client.
  const env = parsed as ApiEnvelope<T>;
  return env.data ?? (parsed as T);
}

export const api = {
  download: (path: string) => doFetch<Blob>(path, { method: 'GET' }, true, true),
  get: <T>(path: string, opts: RequestOptions = {}) => doFetch<T>(path, { ...opts, method: 'GET' }, true),
  post: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    doFetch<T>(path, { ...opts, method: 'POST', body }, true),
  patch: <T>(path: string, body?: unknown, opts: RequestOptions = {}) =>
    doFetch<T>(path, { ...opts, method: 'PATCH', body }, true),
  delete: <T>(path: string, opts: RequestOptions = {}) =>
    doFetch<T>(path, { ...opts, method: 'DELETE' }, true),
  upload: <T>(path: string, formData: FormData, opts: RequestOptions = {}) =>
    doFetch<T>(path, { ...opts, method: 'POST', formData }, true),
};
