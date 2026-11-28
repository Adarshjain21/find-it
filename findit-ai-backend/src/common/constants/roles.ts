export const ROLES = {
  ADMIN: 'ADMIN',
  MODERATOR: 'MODERATOR',
  SECURITY: 'SECURITY',
  USER: 'USER',
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];

export const ALL_ROLES: Role[] = Object.values(ROLES);
