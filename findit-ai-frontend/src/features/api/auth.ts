import { api } from '@/lib/api-client';
import type { AuthPayload, AuthTokens } from '@/types/api';

export interface RegisterPayload {
  email: string;
  password: string;
  displayName: string;
  /** Required: the college the student belongs to. */
  collegeId: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authApi = {
  register: (p: RegisterPayload) => api.post<AuthPayload>('/auth/register', p, { anonymous: true }),
  login: (p: LoginPayload) => api.post<AuthPayload>('/auth/login', p, { anonymous: true }),
  refresh: (refreshToken: string) =>
    api.post<AuthTokens>('/auth/refresh', { refreshToken }, { anonymous: true }),
  logout: (refreshToken: string) =>
    api.post<void>('/auth/logout', { refreshToken }, { anonymous: true }),
};
