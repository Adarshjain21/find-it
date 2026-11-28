import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemsService } from '../items/items.service';
import { CampusesService } from '../campuses/campuses.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { CreateFoundReportDto } from './dto/create-found-report.dto';
import { UpdateFoundReportDto } from './dto/update-found-report.dto';
import { ListFoundReportsQuery } from './dto/list-found-reports.query';
import { Prisma, ReportStatus } from '@prisma/client';
import type { Role } from '../../common/constants/roles';

@Injectable()
export class FoundReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly items: ItemsService,
    private readonly campuses: CampusesService,
    private readonly aiProcessing: AIProcessingService,
  ) {}

  async create(userId: string, dto: CreateFoundReportDto) {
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

    const created = await this.prisma.foundReport.create({
      data: {
        userId,
        itemId: item.id,
        campusId: dto.campusId,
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

    return this.getById(created.id);
  }

  async list(q: ListFoundReportsQuery) {
    const where: Prisma.FoundReportWhereInput = {
      deletedAt: null,
      campusId: q.campusId,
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
        orderBy: { foundAt: 'desc' },
        skip: q.skip,
        take: q.take,
        include: this.baseInclude(),
      }),
      this.prisma.foundReport.count({ where }),
    ]);
    return { total, items };
  }

  async getById(id: string) {
    const report = await this.prisma.foundReport.findUnique({
      where: { id },
      include: this.baseInclude(),
    });
    if (!report || report.deletedAt) throw new NotFoundException('Found report not found.');
    return report;
  }

  async update(id: string, actor: { id: string; role: Role }, dto: UpdateFoundReportDto) {
    const existing = await this.prisma.foundReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Found report not found.');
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

    await this.prisma.foundReport.update({
      where: { id },
      data: {
        campusId: dto.campusId,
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

    return this.getById(id);
  }

  async softDelete(id: string, actor: { id: string; role: Role }) {
    const existing = await this.prisma.foundReport.findUnique({ where: { id } });
    if (!existing || existing.deletedAt) throw new NotFoundException('Found report not found.');
    this.assertCanMutate(existing.userId, actor);
    await this.prisma.foundReport.update({
      where: { id },
      data: { deletedAt: new Date(), status: ReportStatus.CLOSED },
    });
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
      campus: { select: { id: true, name: true, slug: true } },
      foundLocation: { select: { id: true, name: true, slug: true } },
      images: { where: { deletedAt: null }, select: { id: true, storageKey: true } },
    } satisfies Prisma.FoundReportInclude;
  }
}
