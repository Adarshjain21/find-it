import type { Role } from '../constants/roles';

export interface RequestUser {
  sub: string; // user id
  email: string;
  role: Role;
  /** Null for SUPER_ADMIN; set for every other role. Used for college-scoped queries. */
  collegeId: string | null;
  tokenId?: string; // refresh token id, when parsed from refresh JWT
  familyId?: string;
  iat?: number;
  exp?: number;
}
