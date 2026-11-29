import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface AuditEntry {
  actorId?: string;
  actorIp?: string;
  requestId?: string;
  event: string;
  context?: Record<string, unknown>;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly prisma: PrismaService) {}

  async log(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        actorId: entry.actorId,
        actorIp: entry.actorIp?.slice(0, 45),
        requestId: entry.requestId?.slice(0, 64),
        event: entry.event,
        context: (entry.context ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async recent(opts: {
    skip: number;
    take: number;
    actorId?: string;
    event?: string;
    /** Non-super callers set this to their college id; filters to actors in that college. */
    scopedCollegeId?: string;
  }) {
    const where = {
      actorId: opts.actorId,
      event: opts.event,
      ...(opts.scopedCollegeId ? { actor: { collegeId: opts.scopedCollegeId } } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
      }),
      this.prisma.auditLog.count({ where }),
    ]);
    return { total, items };
  }
}
