import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemsService } from '../items/items.service';
import { CollegesService } from '../colleges/colleges.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { CreateFoundReportDto } from './dto/create-found-report.dto';
import { UpdateFoundReportDto } from './dto/update-found-report.dto';
import { ListFoundReportsQuery } from './dto/list-found-reports.query';
import { Prisma, ReportStatus } from '@prisma/client';
import type { Role } from '../../common/constants/roles';
import type { RequestUser } from '../../common/types/request-user';
import { collegeScopeFor, assertSameCollege } from '../../common/scope/college-scope';
import { ROLES } from '../../common/constants/roles';

@Injectable()
export class FoundReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly items: ItemsService,
    private readonly colleges: CollegesService,
    private readonly aiProcessing: AIProcessingService,
  ) {}

  async create(user: RequestUser, dto: CreateFoundReportDto) {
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

    const created = await this.prisma.foundReport.create({
      data: {
        userId: user.sub,
        itemId: item.id,
        collegeId: effectiveCollegeId,
        foundLocationId: dto.foundLocationId,
        foundLat: dto.foundLat,
        foundLng: dto.foundLng,
        foundAt: new Date(dto.foundAt),
        approximateTime: dto.approximateTime,
        description: dto.description,
        custody: dto.custody,
        depositedWithSecurity: dto.depositedWithSecurity ?? false,
        securityNoteNumber: dto.securityNoteNumber,
        language: dto.language ?? 'en',
      },
    });

    if (dto.foundLat != null && dto.foundLng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE found_reports SET found_point = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.foundLng,
        dto.foundLat,
        created.id,
      );
    }

    await Promise.allSettled([
      this.aiProcessing.enqueueExtraction({ reportType: 'FOUND', reportId: created.id }),
      this.aiProcessing.enqueueTextEmbedding({ sourceType: 'FOUND_REPORT', sourceId: created.id }),
      this.aiProcessing.enqueueMatch({ reportType: 'FOUND', reportId: created.id }),
    ]);

    return this.prisma.foundReport.findUnique({
      where: { id: created.id },
      include: this.baseInclude(),
    });
  }

  async list(user: RequestUser, q: ListFoundReportsQuery) {
    const scoped = collegeScopeFor(user);
    const collegeId = scoped ?? q.collegeId;
    const where: Prisma.FoundReportWhereInput = {
      deletedAt: null,
      collegeId,
      userId: q.mine === 'true' ? user.sub : undefined,
      status: q.status,
      custody: q.custody,
      item: q.categoryId ? { categoryId: q.categoryId } : undefined,
      foundAt: (q.foundFrom || q.foundTo) ? {
        gte: q.foundFrom ? new Date(q.foundFrom) : undefined,
        lte: q.foundTo ? new Date(q.foundTo) : undefined,
      } : undefined,
      OR: q.q
        ? [
            { description: { contains: q.q, mode: 'insensitive' } },
            { item: { title: { contains: q.q, mode: 'insensitive' } } },
          ]
        : undefined,
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.foundReport.findMany({
        where,
        orderBy: [{ foundAt: 'desc' }, { id: 'asc' }],
        skip: q.skip,
        take: q.take,
        include: this.baseInclude(),
      }),
      this.prisma.foundReport.count({ where }),
    ]);
    return { total, items };
  }

  async getById(user: RequestUser, id: string) {
    const report = await this.prisma.foundReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
    if (!report || report.deletedAt) throw new NotFoundException('Found report not found.');
    const scoped = collegeScopeFor(user);
    if (scoped !== null && report.collegeId !== scoped) {
      throw new NotFoundException('Found report not found.');
    }
    return report;
  }

  async update(id: string, user: RequestUser, dto: UpdateFoundReportDto) {
    const existing = await this.prisma.foundReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Found report not found.');
    assertSameCollege(user, existing.collegeId);
    this.assertCanMutate(existing.userId, { id: user.sub, role: user.role });
    await this.assertNotLockedByOpenClaim(id, user, 'edit');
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

    await this.prisma.foundReport.update({
      where: { id },
      data: {
        collegeId: dto.collegeId,
        foundLocationId: dto.foundLocationId,
        foundLat: dto.foundLat,
        foundLng: dto.foundLng,
        foundAt: dto.foundAt ? new Date(dto.foundAt) : undefined,
        approximateTime: dto.approximateTime,
        description: dto.description,
        custody: dto.custody,
        depositedWithSecurity: dto.depositedWithSecurity,
        securityNoteNumber: dto.securityNoteNumber,
        language: dto.language,
        status: dto.status,
        resolvedAt:
          dto.status === ReportStatus.RETURNED || dto.status === ReportStatus.CLOSED
            ? new Date()
            : undefined,
      },
    });

    if (dto.foundLat != null && dto.foundLng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE found_reports SET found_point = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.foundLng,
        dto.foundLat,
        id,
      );
    }

    return this.prisma.foundReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
  }

  async softDelete(id: string, user: RequestUser) {
    const existing = await this.prisma.foundReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Found report not found.');
    assertSameCollege(user, existing.collegeId);
    this.assertCanMutate(existing.userId, { id: user.sub, role: user.role });
    await this.assertNotLockedByOpenClaim(id, user, 'delete');
    await this.prisma.foundReport.update({
      where: { id },
      data: { deletedAt: new Date(), status: ReportStatus.CLOSED },
    });
  }

  /**
   * If a claim is currently in flight (PENDING / UNDER_REVIEW / APPROVED) on this
   * found report, the finder cannot edit or delete it — an admin/mod/security
   * must act first (reject the claim, or complete the handover). SUPER_ADMIN and
   * ADMIN/MODERATOR/SECURITY bypass the lock so they can intervene.
   */
  private async assertNotLockedByOpenClaim(
    foundReportId: string,
    actor: RequestUser,
    verb: 'edit' | 'delete',
  ) {
    const privileged =
      actor.role === ROLES.SUPER_ADMIN ||
      actor.role === ROLES.ADMIN ||
      actor.role === ROLES.MODERATOR ||
      actor.role === ROLES.SECURITY;
    if (privileged) return;
    const openClaim = await this.prisma.claim.findFirst({
      where: {
        foundReportId,
        status: { in: ['PENDING', 'UNDER_REVIEW', 'APPROVED'] },
      },
      select: { id: true, status: true },
    });
    if (openClaim) {
      throw new ForbiddenException(
        `You can’t ${verb} this report while a claim is ${openClaim.status.toLowerCase().replace('_', ' ')}. Ask an admin to resolve the claim first.`,
      );
    }
  }

  private assertCanMutate(ownerId: string, actor: { id: string; role: Role }) {
    const privileged = actor.role === 'ADMIN' || actor.role === 'MODERATOR' || actor.role === 'SECURITY';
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
      foundLocation: { select: { id: true, name: true, slug: true } },
      images: { where: { deletedAt: null }, select: { id: true, storageKey: true } },
    } satisfies Prisma.FoundReportInclude;
  }
}
