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
 */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      tokens: null,
      setSession: ({ user, tokens }) => set({ user, tokens }),
      setTokens: (tokens) => set({ tokens }),
      setUser: (user) => set({ user }),
      clear: () => set({ user: null, tokens: null }),
    }),
    {
      name: 'findit-auth',
      partialize: (s) => ({ user: s.user, tokens: s.tokens }),
    },
  ),
);

export function getAccessToken(): string | null {
  return useAuthStore.getState().tokens?.accessToken ?? null;
}

export function getRefreshToken(): string | null {
  return useAuthStore.getState().tokens?.refreshToken ?? null;
}
