import { api } from '@/lib/api-client';
import type { ExtractResponse, Language, MatchRecord, ReportKind, SearchResponse, SearchResultItem } from '@/types/api';

export interface ExtractDetailsPayload {
  text: string;
  language?: Language | 'auto';
  referenceTimestamp?: string;
  timezone?: string;
}

export interface AiSearchPayload {
  query: string;
  side?: ReportKind;
  collegeId?: string;
  categoryId?: string;
  limit?: number;
  mode?: 'semantic' | 'hybrid' | 'keyword';
}

export interface ImageTextSearchPayload {
  text: string;
  side?: ReportKind;
  collegeId?: string;
  categoryId?: string;
  limit?: number;
}

export const aiApi = {
  extractDetails: (p: ExtractDetailsPayload) => api.post<ExtractResponse>('/ai/extract-details', p),

  search: (p: AiSearchPayload) => api.post<SearchResponse>('/ai/search', p),
  searchByImageText: (p: ImageTextSearchPayload) =>
    api.post<SearchResultItem[]>('/ai/search/image/text', p),
  searchByImage: (file: File, opts: { side?: ReportKind; collegeId?: string; categoryId?: string; limit?: number } = {}) => {
    const form = new FormData();
    form.append('file', file);
    const qs = new URLSearchParams();
    if (opts.side) qs.set('side', opts.side);
    if (opts.collegeId) qs.set('collegeId', opts.collegeId);
    if (opts.categoryId) qs.set('categoryId', opts.categoryId);
    if (opts.limit) qs.set('limit', String(opts.limit));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return api.upload<SearchResultItem[]>(`/ai/search/image${suffix}`, form);
  },

  matches: (reportId: string, side: ReportKind) =>
    api.get<MatchRecord[]>(`/ai/matches/${reportId}?side=${side}`),
  recalculate: (p: { reportType: ReportKind; reportId: string }) =>
    api.post<void>('/ai/matches/recalculate', p),
  feedback: (matchId: string, verdict: 'RELEVANT' | 'INCORRECT' | 'UNSURE', comment?: string) =>
    api.post<void>(`/ai/matches/${matchId}/feedback`, { verdict, comment }),
};
