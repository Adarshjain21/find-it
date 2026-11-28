import type { Role } from '../constants/roles';

export interface RequestUser {
  sub: string; // user id
  email: string;
  role: Role;
  tokenId?: string; // refresh token id, when parsed from refresh JWT
  familyId?: string;
  iat?: number;
  exp?: number;
}
