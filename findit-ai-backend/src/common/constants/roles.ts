export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
  SECURITY: 'SECURITY',
  USER: 'USER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Role[] = Object.values(ROLES);

/** Roles that view-scope within their own college. SUPER_ADMIN sees everything. */
export const COLLEGE_SCOPED_ROLES: Role[] = [ROLES.ADMIN, ROLES.MODERATOR, ROLES.SECURITY, ROLES.USER];
