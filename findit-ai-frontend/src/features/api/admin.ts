import { api } from '@/lib/api-client';
import type { AnalyticsOverview, UserRole } from '@/types/api';

export const adminApi = {
  setUserRole: (id: string, role: UserRole) => api.patch<{ id: string; role: UserRole }>(`/admin/users/${id}/role`, { role }),
  setUserActive: (id: string, isActive: boolean) =>
    api.patch<{ id: string; isActive: boolean }>(`/admin/users/${id}/active`, { isActive }),
  moderateReport: (id: string, type: 'LOST' | 'FOUND', action: 'CLOSE' | 'REOPEN' | 'ARCHIVE') =>
    api.post<{ ok: true }>(`/admin/reports/${id}/moderate`, { type, action }),
  actions: (skip = 0, take = 50) => api.get<unknown[]>(`/admin/actions?skip=${skip}&take=${take}`),
  auditLogs: (p: { skip?: number; take?: number; actorId?: string; event?: string } = {}) => {
    const qs = new URLSearchParams();
    qs.set('skip', String(p.skip ?? 0));
    qs.set('take', String(p.take ?? 50));
    if (p.actorId) qs.set('actorId', p.actorId);
    if (p.event) qs.set('event', p.event);
    return api.get<{ total: number; items: unknown[] }>(`/admin/audit-logs?${qs.toString()}`);
  },
};

export const analyticsApi = {
  overview: (collegeId?: string) =>
    api.get<AnalyticsOverview>(`/analytics/overview${collegeId ? `?collegeId=${collegeId}` : ''}`),
  searches7d: (collegeId?: string) =>
    api.get<{ day: string; count: number }[]>(
      `/analytics/searches-7d${collegeId ? `?collegeId=${collegeId}` : ''}`,
    ),
  topCategories: (limit = 10) =>
    api.get<{ name: string; slug: string; count: number }[]>(`/analytics/top-categories?limit=${limit}`),
  matchQuality: () =>
    api.get<{ feedback: Record<string, number>; precisionProxy: number | null }>('/analytics/match-quality'),
};
