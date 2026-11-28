import { api } from '@/lib/api-client';
import type { Notification, PaginatedResponse } from '@/types/api';

export const notificationsApi = {
  list: (p: { skip?: number; take?: number; unreadOnly?: boolean } = {}) =>
    api.get<PaginatedResponse<Notification>>(
      `/notifications?skip=${p.skip ?? 0}&take=${p.take ?? 20}&unreadOnly=${p.unreadOnly ?? false}`,
    ),
  markRead: (id: string) => api.patch<Notification>(`/notifications/${id}/read`),
  markAllRead: () => api.post<{ updated: number }>('/notifications/read-all'),
};
