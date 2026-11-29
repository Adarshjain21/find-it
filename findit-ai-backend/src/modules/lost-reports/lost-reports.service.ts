import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemsService } from '../items/items.service';
import { CollegesService } from '../colleges/colleges.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { CreateLostReportDto } from './dto/create-lost-report.dto';
import { UpdateLostReportDto } from './dto/update-lost-report.dto';
import { ListLostReportsQuery } from './dto/list-lost-reports.query';
import { Prisma, ReportStatus } from '@prisma/client';
import type { Role } from '../../common/constants/roles';
import type { RequestUser } from '../../common/types/request-user';
import { collegeScopeFor, assertSameCollege } from '../../common/scope/college-scope';
import { ROLES } from '../../common/constants/roles';

@Injectable()
export class LostReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly items: ItemsService,
    private readonly colleges: CollegesService,
    private readonly aiProcessing: AIProcessingService,
  ) {}

  async create(user: RequestUser, dto: CreateLostReportDto) {
    // Non-super users can only file reports in their own college, no matter
    // what collegeId they pass.
    const effectiveCollegeId = user.role === ROLES.SUPER_ADMIN ? dto.collegeId : user.collegeId;
    if (!effectiveCollegeId) {
      throw new ForbiddenException('You must belong to a college to file a report.');
    }
    await this.colleges.ensureExists(effectiveCollegeId);

    const item = await this.items.create({
      title: dto.title,
      description: dto.description,
      categoryId: dto.categoryId,
      brand: dto.brand,
      model: dto.model,
      color: dto.color,
      attributes: dto.attributes,
    });

    const created = await this.prisma.lostReport.create({
      data: {
        userId: user.sub,
        itemId: item.id,
        collegeId: effectiveCollegeId,
        lastSeenLocationId: dto.lastSeenLocationId,
        lastSeenLat: dto.lastSeenLat,
        lastSeenLng: dto.lastSeenLng,
        lostAt: new Date(dto.lostAt),
        approximateTime: dto.approximateTime,
        description: dto.description,
        rewardOffered: dto.rewardOffered,
        language: dto.language ?? 'en',
      },
    });

    if (dto.lastSeenLat != null && dto.lastSeenLng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE lost_reports SET last_seen_point = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lastSeenLng,
        dto.lastSeenLat,
        created.id,
      );
    }

    // Fire-and-forget AI jobs. Failures are logged by the queue; we never block the user on AI.
    await Promise.allSettled([
      this.aiProcessing.enqueueExtraction({ reportType: 'LOST', reportId: created.id }),
      this.aiProcessing.enqueueTextEmbedding({ sourceType: 'LOST_REPORT', sourceId: created.id }),
      this.aiProcessing.enqueueMatch({ reportType: 'LOST', reportId: created.id }),
    ]);

    return this.prisma.lostReport.findUnique({
      where: { id: created.id },
      include: this.baseInclude(),
    });
  }

  async list(user: RequestUser, q: ListLostReportsQuery) {
    const scoped = collegeScopeFor(user);
    // SUPER_ADMIN (scoped=null) can optionally filter by q.collegeId; everyone
    // else is forced to their own college regardless of what they pass.
    const collegeId = scoped ?? q.collegeId;
    const where: Prisma.LostReportWhereInput = {
      deletedAt: null,
      collegeId,
      userId: q.mine === 'true' ? user.sub : undefined,
      status: q.status,
      item: q.categoryId ? { categoryId: q.categoryId } : undefined,
      lostAt: (q.lostFrom || q.lostTo) ? {
        gte: q.lostFrom ? new Date(q.lostFrom) : undefined,
        lte: q.lostTo ? new Date(q.lostTo) : undefined,
      } : undefined,
      OR: q.q
        ? [
            { description: { contains: q.q, mode: 'insensitive' } },
            { item: { title: { contains: q.q, mode: 'insensitive' } } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.lostReport.findMany({
        where,
        orderBy: [{ lostAt: 'desc' }, { id: 'asc' }],
        skip: q.skip,
        take: q.take,
        include: this.baseInclude(),
      }),
      this.prisma.lostReport.count({ where }),
    ]);
    return { total, items };
  }

  async getById(user: RequestUser, id: string) {
    const report = await this.prisma.lostReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
    if (!report || report.deletedAt) throw new NotFoundException('Lost report not found.');
    // Enforce college scope: non-super users can only read their college's reports.
    const scoped = collegeScopeFor(user);
    if (scoped !== null && report.collegeId !== scoped) {
      // Behave as not-found rather than forbidden to avoid leaking existence.
      throw new NotFoundException('Lost report not found.');
    }
    return report;
  }

  async update(id: string, user: RequestUser, dto: UpdateLostReportDto) {
    const existing = await this.prisma.lostReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Lost report not found.');
    assertSameCollege(user, existing.collegeId);
    this.assertCanMutate(existing.userId, { id: user.sub, role: user.role });
    // Non-super users cannot move a report into a different college.
    if (dto.collegeId && user.role !== ROLES.SUPER_ADMIN && dto.collegeId !== existing.collegeId) {
      throw new ForbiddenException('You cannot move this report to another college.');
    }

    if (dto.title || dto.description || dto.categoryId || dto.brand || dto.model || dto.color || dto.attributes) {
      await this.items.update(existing.itemId, {
        title: dto.title,
        description: dto.description,
        categoryId: dto.categoryId,
        brand: dto.brand,
        model: dto.model,
        color: dto.color,
        attributes: dto.attributes,
      });
    }

    await this.prisma.lostReport.update({
      where: { id },
      data: {
        collegeId: dto.collegeId,
        lastSeenLocationId: dto.lastSeenLocationId,
        lastSeenLat: dto.lastSeenLat,
        lastSeenLng: dto.lastSeenLng,
        lostAt: dto.lostAt ? new Date(dto.lostAt) : undefined,
        approximateTime: dto.approximateTime,
        description: dto.description,
        rewardOffered: dto.rewardOffered,
        language: dto.language,
        status: dto.status,
        resolvedAt:
          dto.status === ReportStatus.RETURNED || dto.status === ReportStatus.CLOSED
            ? new Date()
            : undefined,
      },
    });

    if (dto.lastSeenLat != null && dto.lastSeenLng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE lost_reports SET last_seen_point = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lastSeenLng,
        dto.lastSeenLat,
        id,
      );
    }
    return this.prisma.lostReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
  }

  async softDelete(id: string, user: RequestUser) {
    const existing = await this.prisma.lostReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Lost report not found.');
    assertSameCollege(user, existing.collegeId);
    this.assertCanMutate(existing.userId, { id: user.sub, role: user.role });
    await this.prisma.lostReport.update({
      where: { id },
      data: { deletedAt: new Date(), status: ReportStatus.CLOSED },
    });
  }

  private assertCanMutate(ownerId: string, actor: { id: string; role: Role }) {
    const privileged = actor.role === 'ADMIN' || actor.role === 'MODERATOR';
    if (!privileged && ownerId !== actor.id) {
      throw new ForbiddenException('You can only modify your own reports.');
    }
  }

  private baseInclude() {
    return {
      item: {
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { where: { deletedAt: null }, select: { id: true, storageKey: true } },
        },
      },
      college: { select: { id: true, name: true, slug: true } },
      lastSeenLocation: { select: { id: true, name: true, slug: true } },
      images: { where: { deletedAt: null }, select: { id: true, storageKey: true } },
    } satisfies Prisma.LostReportInclude;
  }
}
