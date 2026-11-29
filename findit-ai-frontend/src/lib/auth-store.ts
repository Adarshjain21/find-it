'use client';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuthTokens, AuthUser } from '@/types/api';

interface AuthState {
  user: AuthUser | null;
  tokens: AuthTokens | null;
  setSession: (payload: { user: AuthUser; tokens: AuthTokens }) => void;
  setTokens: (tokens: AuthTokens) => void;
  setUser: (user: AuthUser) => void;
  clear: () => void;
}

/**
 * NOTE on storage:
 *   The backend issues bearer tokens, not cookies. We persist them in localStorage so the
 *   SPA can send Authorization headers. This is the standard SPA pattern; risks are XSS,
 *   which we mitigate by: strict CSP in prod, no `dangerouslySetInnerHTML` of user content,
 *   `httpOnly`-like access via the Zustand store (never written into the DOM).
 *
 *   To switch to httpOnly cookies, the backend needs to set them on /auth/login and
 *   /auth/refresh; this file's store would then only hold the user object.
 *
 * NOTE on the session cookie:
 *   We also set a non-sensitive `findit-session` cookie so Next.js middleware (which can't
 *   read localStorage) can gate routing — redirecting logged-in users away from /login and
 *   /register, and unauthenticated users away from private pages. The cookie contains no
 *   token; it is just a presence flag. All real API calls still require the Bearer token.
 */
export const SESSION_COOKIE_NAME = 'findit-session';
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 days, same as a refresh-token horizon

function setSessionCookie() {
  if (typeof document === 'undefined') return;
  const secure = typeof location !== 'undefined' && location.protocol === 'https:' ? '; secure' : '';
  document.cookie = `${SESSION_COOKIE_NAME}=1; path=/; max-age=${SESSION_COOKIE_MAX_AGE}; samesite=lax${secure}`;
}

function clearSessionCookie() {
  if (typeof document === 'undefined') return;
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      setSession: ({ user, tokens }) => {
        setSessionCookie();
        set({ user, tokens });
      },
      setTokens: (tokens) => {
        setSessionCookie();
        set({ tokens });
      },
      setUser: (user) => set({ user }),
      clear: () => {
        clearSessionCookie();
        set({ user: null, tokens: null });
      },
    }),
    {
      name: 'findit-auth',
      partialize: (s) => ({ user: s.user, tokens: s.tokens }),
      // Rehydrate the cookie after client-side hydration, so a returning user
      // whose cookie expired (but whose localStorage survives) is still gated correctly.
      onRehydrateStorage: () => (state) => {
        if (state?.user && state?.tokens) setSessionCookie();
        else clearSessionCookie();
      },
    },
  ),
);

export function getAccessToken(): string | null {
  return useAuthStore.getState().tokens?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return useAuthStore.getState().tokens?.refreshToken ?? null;
}
