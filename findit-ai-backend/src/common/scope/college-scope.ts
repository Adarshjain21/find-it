import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { RequestUser } from '../types/request-user';
import { ROLES } from '../constants/roles';

/**
 * College scoping helper. Services should call this to decide what college-scoped
 * query filter to apply for the current user.
 *
 * Returns:
 *   - `null` → the user is SUPER_ADMIN; no filter (sees everything across all colleges).
 *   - string → the UUID of the user's college; services must filter `WHERE collegeId = <value>`.
 *
 * Non-SUPER_ADMIN user with a null collegeId (shouldn't happen in normal flow) is
 * still forced into "sees nothing" by returning a sentinel UUID that won't match
 * any row.
 */
export function collegeScopeFor(user: RequestUser): string | null {
  if (user.role === ROLES.SUPER_ADMIN) return null;
  return user.collegeId ?? '00000000-0000-0000-0000-000000000000';
}

/**
 * Convenience for Prisma `where` fragments. Returns an object spread that either
 * narrows by collegeId or returns an empty object (SUPER_ADMIN).
 */
export function collegeWhere(user: RequestUser): { collegeId?: string } {
  const scope = collegeScopeFor(user);
  return scope === null ? {} : { collegeId: scope };
}

/**
 * Enforce that the resource the actor is touching lives in the actor's own college.
 * SUPER_ADMIN bypasses. Throws Forbidden otherwise — callers that want to prefer
 * leak-resistant 404s should use {@link assertSameCollegeOrNotFound} instead.
 */
export function assertSameCollege(user: RequestUser, resourceCollegeId: string | null | undefined): void {
  if (user.role === ROLES.SUPER_ADMIN) return;
  if (!resourceCollegeId || resourceCollegeId !== user.collegeId) {
    throw new ForbiddenException('Resource belongs to a different college.');
  }
}

/**
 * Same as {@link assertSameCollege} but throws NotFound instead of Forbidden —
 * preferred for read paths where leaking existence of a resource is a privacy
 * concern (e.g. "a report with this UUID exists, just not yours").
 */
export function assertSameCollegeOrNotFound(
  user: RequestUser,
  resourceCollegeId: string | null | undefined,
  message = 'Not found.',
): void {
  if (user.role === ROLES.SUPER_ADMIN) return;
  if (!resourceCollegeId || resourceCollegeId !== user.collegeId) {
    throw new NotFoundException(message);
  }
}
