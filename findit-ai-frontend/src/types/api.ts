/**
 * API contract types mirroring the NestJS backend (see findit-ai-backend docs/FRONTEND_INTEGRATION.md
 * and the live /api/v1/docs-json OpenAPI spec). Keep these in sync when the backend evolves.
 */

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'MODERATOR' | 'SECURITY' | 'USER';
export type Language = 'en' | 'hi';
export type ReportKind = 'LOST' | 'FOUND';
export type ReportStatus =
  | 'DRAFT'
  | 'ACTIVE'
  | 'MATCHED'
  | 'CLAIMED'
  | 'RETURNED'
  | 'CLOSED'
  | 'EXPIRED';
export type Custody = 'KEEPER_HAS_IT' | 'DEPOSITED_WITH_SECURITY' | 'HANDED_OVER';
export type ClaimStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'CANCELLED'
  | 'COMPLETED';
export type NotificationType =
  | 'MATCH_FOUND'
  | 'STRONG_MATCH'
  | 'CLAIM_APPROVED'
  | 'CLAIM_REJECTED'
  | 'HANDOVER_COMPLETED'
  | 'ADMIN_ANNOUNCEMENT';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  requestId?: string;
  timestamp: string;
}

export interface ApiError {
  success: false;
  error: { code: string; message: string; details?: unknown };
  requestId?: string;
  timestamp: string;
  path?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  displayName: string | null;
  collegeId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
}

export interface AuthPayload {
  user: AuthUser;
  tokens: AuthTokens;
}

export interface UserProfile {
  displayName: string;
  phoneNumber: string | null;
  language: Language;
  collegeId: string | null;
  avatarUrl: string | null;
  college: { id: string; name: string; slug: string } | null;
}

export interface UserDetails {
  id: string;
  email: string;
  role: UserRole;
  collegeId: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: string;
  profile: UserProfile | null;
}

export interface University {
  id: string;
  name: string;
  slug: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
}

export interface College {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  centroidLat: string | number | null;
  centroidLng: string | number | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  universityId?: string | null;
  university?: University | null;
}

export interface CollegeLocation {
  id: string;
  name: string;
  slug: string;
  aliases: string[];
  lat: string | number | null;
  lng: string | number | null;
  description: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string | null;
  parentId: string | null;
  children?: Category[];
}

export interface Report {
  id: string;
  userId: string;
  collegeId: string;
  description: string;
  status: ReportStatus;
  language: Language;
  createdAt: string;
  updatedAt: string;
  item: {
    id: string;
    title: string;
    brand?: string | null;
    model?: string | null;
    color?: string | null;
    category?: { id: string; name: string; slug: string } | null;
    images?: { id: string }[];
  };
  college: { id: string; name: string; slug: string };
  images: { id: string }[];
}

export interface LostReport extends Report {
  lostAt: string;
  approximateTime: string | null;
  rewardOffered: number | null;
  lastSeenLat: string | number | null;
  lastSeenLng: string | number | null;
  lastSeenLocation: { id: string; name: string; slug: string } | null;
}

export interface FoundReport extends Report {
  foundAt: string;
  approximateTime: string | null;
  custody: Custody;
  depositedWithSecurity: boolean;
  securityNoteNumber: string | null;
  foundLat: string | number | null;
  foundLng: string | number | null;
  foundLocation: { id: string; name: string; slug: string } | null;
}

export interface PaginatedResponse<T> {
  total: number;
  items: T[];
  unread?: number;
}

export interface ExtractedFields {
  intent:
    | 'lost_item_search'
    | 'found_item_search'
    | 'report_lost'
    | 'report_found'
    | 'unknown';
  category: string | null;
  item_type: string | null;
  brand: string | null;
  model: string | null;
  color: string | null;
  distinctive_features: string[];
  location: string | null;
  date_iso: string | null;
  time_period: 'morning' | 'afternoon' | 'evening' | 'night' | null;
  language: Language;
}

export interface ExtractResponse {
  original_query: string;
  extracted: ExtractedFields;
  model_name: string;
  model_version: string;
  latency_ms: number;
  degraded: boolean;
  degraded_reason: string | null;
}

export interface SearchResultItem {
  reportId: string;
  side: ReportKind;
  title: string;
  description: string;
  college: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string } | null;
  location: { id: string; name: string; slug: string } | null;
  at: string;
  imageIds: string[];
  score: number;
  retrieval: 'semantic' | 'keyword' | 'hybrid';
  rerankScore?: number;
  reasons: string[];
}

export interface SearchResponse {
  mode: 'semantic' | 'hybrid' | 'keyword';
  query: string;
  side: ReportKind;
  total: number;
  latencyMs: number;
  degraded: boolean;
  degradedReason?: string | null;
  extracted?: ExtractedFields | null;
  results: SearchResultItem[];
}

export interface MatchFactorScores {
  semantic?: number;
  image?: number;
  category?: number;
  location?: number;
  time?: number;
  attributes?: number;
}

export interface MatchRecord {
  id: string;
  lostReportId: string;
  foundReportId: string;
  score: number;
  factorScores: MatchFactorScores;
  explanation: string;
  algorithmVersion: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface Claim {
  id: string;
  foundReportId: string;
  claimantId: string;
  status: ClaimStatus;
  rationale: string;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  foundReport?: { id: string; description: string; userId?: string };
  verifications?: ClaimVerification[];
  handover?: HandoverRecord | null;
}

export interface ClaimVerification {
  id: string;
  evidenceType: string;
  description: string | null;
  mimeType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface HandoverRecord {
  id: string;
  recipientName: string;
  recipientIdType: string | null;
  recipientIdNumber: string | null;
  locationLabel: string | null;
  notes: string | null;
  handoverAt: string;
}

export interface AnalyticsOverview {
  lost: number;
  found: number;
  matched: number;
  returned: number;
  pendingClaims: number;
  recoveryRate: number;
}
