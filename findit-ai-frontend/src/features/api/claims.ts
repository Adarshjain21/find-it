import { api } from '@/lib/api-client';
import type { Claim, ClaimStatus } from '@/types/api';

export interface CreateClaimPayload {
  foundReportId: string;
  lostReportId?: string;
  rationale: string;
}

export interface ReviewClaimPayload {
  status: Extract<ClaimStatus, 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW'>;
  rejectionReason?: string;
}

export interface HandoverPayload {
  recipientName: string;
  recipientIdType?: string;
  recipientIdNumber?: string;
  locationLabel?: string;
  notes?: string;
}

export const claimsApi = {
  create: (p: CreateClaimPayload) => api.post<Claim>('/claims', p),
  mine: () => api.get<Claim[]>('/claims/mine'),
  pending: () => api.get<Claim[]>('/claims/pending'),
  open: () => api.get<Claim[]>('/claims/pending?includeApproved=true'),
  downloadEvidence: (id: string) => api.download(`/claims/evidence/${id}/content`),
  get: (id: string) => api.get<Claim>(`/claims/${id}`),
  uploadEvidence: (id: string, file: File, evidenceType: string, description?: string) => {
    const form = new FormData();
    form.append('file', file);
    const qs = new URLSearchParams();
    qs.set('evidenceType', evidenceType);
    if (description) qs.set('description', description);
    return api.upload<{ id: string; evidenceType: string; mimeType: string; sizeBytes: number }>(
      `/claims/${id}/evidence?${qs.toString()}`,
      form,
    );
  },
  review: (id: string, p: ReviewClaimPayload) => api.patch<Claim>(`/claims/${id}/review`, p),
  handover: (id: string, p: HandoverPayload) => api.post<{ handover: unknown; claim: Claim }>(`/claims/${id}/handover`, p),
};
