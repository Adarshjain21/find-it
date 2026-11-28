import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemsService } from '../items/items.service';
import { CampusesService } from '../campuses/campuses.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { CreateLostReportDto } from './dto/create-lost-report.dto';
import { UpdateLostReportDto } from './dto/update-lost-report.dto';
import { ListLostReportsQuery } from './dto/list-lost-reports.query';
import { Prisma, ReportStatus } from '@prisma/client';
import type { Role } from '../../common/constants/roles';

@Injectable()
export class LostReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly items: ItemsService,
    private readonly campuses: CampusesService,
    private readonly aiProcessing: AIProcessingService,
  ) {}

  async create(userId: string, dto: CreateLostReportDto) {
    await this.campuses.ensureExists(dto.campusId);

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
        userId,
        itemId: item.id,
        campusId: dto.campusId,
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

    return this.getById(created.id);
  }

  async list(q: ListLostReportsQuery) {
    const where: Prisma.LostReportWhereInput = {
      deletedAt: null,
      campusId: q.campusId,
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
        orderBy: { lostAt: 'desc' },
        skip: q.skip,
        take: q.take,
        include: this.baseInclude(),
      }),
      this.prisma.lostReport.count({ where }),
    ]);
    return { total, items };
  }

  async getById(id: string) {
    const report = await this.prisma.lostReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
    if (!report || report.deletedAt) throw new NotFoundException('Lost report not found.');
    return report;
  }

  async update(
    id: string,
    actor: { id: string; role: Role },
    dto: UpdateLostReportDto,
  ) {
    const existing = await this.prisma.lostReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Lost report not found.');
    this.assertCanMutate(existing.userId, actor);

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
        campusId: dto.campusId,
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
    return this.getById(id);
  }

  async softDelete(id: string, actor: { id: string; role: Role }) {
    const existing = await this.prisma.lostReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Lost report not found.');
    this.assertCanMutate(existing.userId, actor);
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
      campus: { select: { id: true, name: true, slug: true } },
      lastSeenLocation: { select: { id: true, name: true, slug: true } },
      images: { where: { deletedAt: null }, select: { id: true, storageKey: true } },
    } satisfies Prisma.LostReportInclude;
  }
}
