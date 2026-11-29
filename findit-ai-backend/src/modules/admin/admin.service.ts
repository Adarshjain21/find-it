import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import type { RequestUser } from '../../common/types/request-user';
import { ROLES } from '../../common/constants/roles';
import { assertSameCollege, collegeScopeFor } from '../../common/scope/college-scope';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogsService,
  ) {}

  async setUserRole(actor: RequestUser, userId: string, role: UserRole) {
    if (actor.sub === userId) throw new BadRequestException('Admins cannot change their own role.');
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u || u.deletedAt) throw new NotFoundException('User not found.');
    // Non-super admin can only modify users in their own college and cannot
    // elevate anyone to SUPER_ADMIN.
    if (actor.role !== ROLES.SUPER_ADMIN) {
      assertSameCollege(actor, u.collegeId);
      if (role === ROLES.SUPER_ADMIN) {
        throw new ForbiddenException('Only a SUPER_ADMIN can assign the SUPER_ADMIN role.');
      }
      if (u.role === ROLES.SUPER_ADMIN) {
        throw new ForbiddenException('Only a SUPER_ADMIN can change a SUPER_ADMIN.');
      }
    }
    const before = u.role;

    const updated = await this.prisma.user.update({ where: { id: userId }, data: { role } });
    await this.prisma.adminAction.create({
      data: {
        adminId: actor.sub,
        action: 'user.role.change',
        targetType: 'user',
        targetId: userId,
        beforeState: { role: before },
        afterState: { role },
      },
    });
    await this.audit.log({
      actorId: actor.sub,
      event: 'admin.user.role.change',
      context: { userId, before, after: role },
    });
    return { id: updated.id, role: updated.role };
  }

  async setUserActive(actor: RequestUser, userId: string, isActive: boolean) {
    if (actor.sub === userId) throw new BadRequestException('Admins cannot deactivate themselves.');
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new NotFoundException('User not found.');
    if (actor.role !== ROLES.SUPER_ADMIN) {
      assertSameCollege(actor, u.collegeId);
      if (u.role === ROLES.SUPER_ADMIN) {
        throw new ForbiddenException('Only a SUPER_ADMIN can deactivate a SUPER_ADMIN.');
      }
    }

    const updated = await this.prisma.user.update({ where: { id: userId }, data: { isActive } });
    await this.prisma.adminAction.create({
      data: {
        adminId: actor.sub,
        action: isActive ? 'user.activate' : 'user.deactivate',
        targetType: 'user',
        targetId: userId,
      },
    });
    await this.audit.log({
      actorId: actor.sub,
      event: 'admin.user.active.set',
      context: { userId, isActive },
    });
    return { id: updated.id, isActive: updated.isActive };
  }

  async moderateReport(
    actor: RequestUser,
    type: 'LOST' | 'FOUND',
    reportId: string,
    action: 'CLOSE' | 'REOPEN' | 'ARCHIVE',
  ) {
    const now = new Date();
    if (type === 'LOST') {
      const r = await this.prisma.lostReport.findUnique({ where: { id: reportId } });
      if (!r) throw new NotFoundException('Lost report not found.');
      assertSameCollege(actor, r.collegeId);
      const data =
        action === 'ARCHIVE'
          ? { deletedAt: now, status: 'CLOSED' as const }
          : action === 'CLOSE'
            ? { status: 'CLOSED' as const, resolvedAt: now }
            : { status: 'ACTIVE' as const, resolvedAt: null, deletedAt: null };
      await this.prisma.lostReport.update({ where: { id: reportId }, data });
    } else {
      const r = await this.prisma.foundReport.findUnique({ where: { id: reportId } });
      if (!r) throw new NotFoundException('Found report not found.');
      assertSameCollege(actor, r.collegeId);
      const data =
        action === 'ARCHIVE'
          ? { deletedAt: now, status: 'CLOSED' as const }
          : action === 'CLOSE'
            ? { status: 'CLOSED' as const, resolvedAt: now }
            : { status: 'ACTIVE' as const, resolvedAt: null, deletedAt: null };
      await this.prisma.foundReport.update({ where: { id: reportId }, data });
    }

    await this.prisma.adminAction.create({
      data: {
        adminId: actor.sub,
        action: `report.${action.toLowerCase()}`,
        targetType: `report.${type.toLowerCase()}`,
        targetId: reportId,
      },
    });
    await this.audit.log({
      actorId: actor.sub,
      event: `admin.report.${action.toLowerCase()}`,
      context: { type, reportId },
    });
    return { ok: true };
  }

  async listAdminActions(actor: RequestUser, opts: { skip: number; take: number }) {
    // Scope by the acting admin's college: show only actions taken by admins in
    // the same college (SUPER_ADMIN sees all).
    const scoped = collegeScopeFor(actor);
    return this.prisma.adminAction.findMany({
      where:
        scoped === null
          ? {}
          : { admin: { collegeId: scoped } },
      orderBy: { createdAt: 'desc' },
      skip: opts.skip,
      take: opts.take,
      include: { admin: { select: { id: true, email: true } } },
    });
  }
}
