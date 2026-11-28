import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditLogsService,
  ) {}

  async setUserRole(adminId: string, userId: string, role: UserRole) {
    if (adminId === userId) throw new BadRequestException('Admins cannot change their own role.');
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u || u.deletedAt) throw new NotFoundException('User not found.');
    const before = u.role;

    const updated = await this.prisma.user.update({ where: { id: userId }, data: { role } });
    await this.prisma.adminAction.create({
      data: {
        adminId,
        action: 'user.role.change',
        targetType: 'user',
        targetId: userId,
        beforeState: { role: before },
        afterState: { role },
      },
    });
    await this.audit.log({ actorId: adminId, event: 'admin.user.role.change', context: { userId, before, after: role } });
    return { id: updated.id, role: updated.role };
  }

  async setUserActive(adminId: string, userId: string, isActive: boolean) {
    if (adminId === userId) throw new BadRequestException('Admins cannot deactivate themselves.');
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u) throw new NotFoundException('User not found.');

    const updated = await this.prisma.user.update({ where: { id: userId }, data: { isActive } });
    await this.prisma.adminAction.create({
      data: {
        adminId,
        action: isActive ? 'user.activate' : 'user.deactivate',
        targetType: 'user',
        targetId: userId,
      },
    });
    await this.audit.log({ actorId: adminId, event: 'admin.user.active.set', context: { userId, isActive } });
    return { id: updated.id, isActive: updated.isActive };
  }

  async moderateReport(
    adminId: string,
    type: 'LOST' | 'FOUND',
    reportId: string,
    action: 'CLOSE' | 'REOPEN' | 'ARCHIVE',
  ) {
    const now = new Date();
    if (type === 'LOST') {
      const r = await this.prisma.lostReport.findUnique({ where: { id: reportId } });
      if (!r) throw new NotFoundException('Lost report not found.');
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
        adminId,
        action: `report.${action.toLowerCase()}`,
        targetType: `report.${type.toLowerCase()}`,
        targetId: reportId,
      },
    });
    await this.audit.log({ actorId: adminId, event: `admin.report.${action.toLowerCase()}`, context: { type, reportId } });
    return { ok: true };
  }

  listAdminActions(opts: { skip: number; take: number }) {
    return this.prisma.adminAction.findMany({
      orderBy: { createdAt: 'desc' },
      skip: opts.skip,
      take: opts.take,
      include: { admin: { select: { id: true, email: true } } },
    });
  }
}
