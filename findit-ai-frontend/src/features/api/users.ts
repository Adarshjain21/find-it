import { api } from '@/lib/api-client';
import type { Language, UserDetails } from '@/types/api';

export interface UpdateProfilePayload {
  displayName?: string;
  phoneNumber?: string;
  language?: Language;
  collegeId?: string;
  avatarUrl?: string;
}

export const usersApi = {
  me: () => api.get<UserDetails>('/users/me'),
  updateMe: (p: UpdateProfilePayload) => api.patch<UserDetails>('/users/me', p),
  list: (p: { skip?: number; take?: number } = {}) =>
    api.get<{ total: number; items: UserDetails[] }>(`/users?skip=${p.skip ?? 0}&take=${p.take ?? 20}`),
};
