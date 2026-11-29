import { api } from '@/lib/api-client';
import type { Custody, FoundReport, Language, LostReport, PaginatedResponse, ReportStatus } from '@/types/api';

export interface CreateLostReportPayload {
  collegeId: string;
  title: string;
  description: string;
  categoryId?: string;
  brand?: string;
  model?: string;
  color?: string;
  attributes?: Record<string, unknown>;
  lastSeenLocationId?: string;
  lastSeenLat?: number;
  lastSeenLng?: number;
  lostAt: string;
  approximateTime?: string;
  rewardOffered?: number;
  language?: Language;
}

export interface CreateFoundReportPayload {
  collegeId: string;
  title: string;
  description: string;
  categoryId?: string;
  brand?: string;
  model?: string;
  color?: string;
  attributes?: Record<string, unknown>;
  foundLocationId?: string;
  foundLat?: number;
  foundLng?: number;
  foundAt: string;
  approximateTime?: string;
  custody?: Custody;
  depositedWithSecurity?: boolean;
  securityNoteNumber?: string;
  language?: Language;
}

export interface ListReportsQuery {
  collegeId?: string;
  categoryId?: string;
  status?: ReportStatus;
  q?: string;
  skip?: number;
  take?: number;
  lostFrom?: string;
  lostTo?: string;
  foundFrom?: string;
  foundTo?: string;
  custody?: Custody;
}

type ListLostReportsQuery = ListReportsQuery & { mine?: 'true' };

function qs(p: Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) {
    if (v !== undefined && v !== null && v !== '') params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : '';
}

export const reportsApi = {
  listLost: (q: ListLostReportsQuery = {}) =>
    api.get<PaginatedResponse<LostReport>>(`/lost-reports${qs(q as Record<string, string | number | undefined>)}`),
  getLost: (id: string) => api.get<LostReport>(`/lost-reports/${id}`),
  createLost: (p: CreateLostReportPayload) => api.post<LostReport>('/lost-reports', p),
  updateLost: (id: string, p: Partial<CreateLostReportPayload> & { status?: ReportStatus }) =>
    api.patch<LostReport>(`/lost-reports/${id}`, p),
  closeLost: (id: string) => api.delete<void>(`/lost-reports/${id}`),

  listFound: (q: ListReportsQuery = {}) =>
    api.get<PaginatedResponse<FoundReport>>(`/found-reports${qs(q as Record<string, string | number | undefined>)}`),
  getFound: (id: string) => api.get<FoundReport>(`/found-reports/${id}`),
  createFound: (p: CreateFoundReportPayload) => api.post<FoundReport>('/found-reports', p),
  updateFound: (id: string, p: Partial<CreateFoundReportPayload> & { status?: ReportStatus }) =>
    api.patch<FoundReport>(`/found-reports/${id}`, p),
  closeFound: (id: string) => api.delete<void>(`/found-reports/${id}`),
};
