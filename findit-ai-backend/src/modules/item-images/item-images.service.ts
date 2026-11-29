import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import type { RequestUser } from '../../common/types/request-user';
import { ROLES } from '../../common/constants/roles';
import { assertSameCollege, assertSameCollegeOrNotFound } from '../../common/scope/college-scope';

export interface UploadInput {
  actor: RequestUser;
  bytes: Buffer;
  mimeType: string;
  originalName?: string;
  lostReportId?: string;
  foundReportId?: string;
}

@Injectable()
export class ItemImagesService {
  private readonly logger = new Logger(ItemImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly aiProcessing: AIProcessingService,
  ) {}

  async upload(input: UploadInput) {
    if (!input.lostReportId && !input.foundReportId) {
      throw new BadRequestException('An image must attach to a lost or found report.');
    }
    if (input.lostReportId && input.foundReportId) {
      throw new BadRequestException('An image cannot attach to both a lost and found report.');
    }

    if (input.lostReportId) {
      const r = await this.prisma.lostReport.findUnique({ where: { id: input.lostReportId } });
      if (!r || r.deletedAt) throw new NotFoundException('Lost report not found.');
      assertSameCollege(input.actor, r.collegeId);
    } else if (input.foundReportId) {
      const r = await this.prisma.foundReport.findUnique({ where: { id: input.foundReportId } });
      if (!r || r.deletedAt) throw new NotFoundException('Found report not found.');
      assertSameCollege(input.actor, r.collegeId);
    }

    const stored = await this.storage.saveImage({
      bytes: input.bytes,
      mimeType: input.mimeType,
      originalName: input.originalName,
    });

    const image = await this.prisma.itemImage.create({
      data: {
        uploadedById: input.actor.sub,
        lostReportId: input.lostReportId,
        foundReportId: input.foundReportId,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        checksum: stored.checksum,
      },
    });

    await Promise.allSettled([
      this.aiProcessing.enqueueImageEmbedding({ imageId: image.id }),
      this.aiProcessing.enqueueMatch({
        reportType: input.lostReportId ? 'LOST' : 'FOUND',
        reportId: (input.lostReportId ?? input.foundReportId) as string,
      }),
    ]);

    return image;
  }

  async getBytes(id: string, actor: RequestUser): Promise<{ bytes: Buffer; mimeType: string }> {
    const image = await this.prisma.itemImage.findUnique({
      where: { id },
      include: {
        lostReport: { select: { userId: true, deletedAt: true, collegeId: true } },
        foundReport: { select: { userId: true, deletedAt: true, collegeId: true } },
      },
    });
    if (!image || image.deletedAt) throw new NotFoundException('Image not found.');

    const reportCollegeId = image.lostReport?.collegeId ?? image.foundReport?.collegeId ?? null;
    // An image unattached to a report bypasses the college check — but normal
    // uploads always attach, so this is an edge case for seed/system uploads.
    if (reportCollegeId !== null) {
      assertSameCollegeOrNotFound(actor, reportCollegeId, 'Image not found.');
    }

    const isPublic = image.isPublic;
    const ownerId = image.lostReport?.userId ?? image.foundReport?.userId ?? image.uploadedById;
    const privileged =
      actor.role === ROLES.SUPER_ADMIN || actor.role === ROLES.ADMIN || actor.role === ROLES.MODERATOR;
    if (!isPublic && !privileged && ownerId !== actor.sub) {
      throw new ForbiddenException('Not allowed to view this image.');
    }

    const bytes = await this.storage.readAsBuffer(image.storageKey);
    return { bytes, mimeType: image.mimeType };
  }
}
