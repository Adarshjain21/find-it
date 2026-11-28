import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { StorageService } from '../../common/storage/storage.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import type { Role } from '../../common/constants/roles';

export interface UploadInput {
  userId: string;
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

    // Verify ownership (or privileged role) at the caller level; here we just verify existence.
    if (input.lostReportId) {
      const r = await this.prisma.lostReport.findUnique({ where: { id: input.lostReportId } });
      if (!r || r.deletedAt) throw new NotFoundException('Lost report not found.');
    } else if (input.foundReportId) {
      const r = await this.prisma.foundReport.findUnique({ where: { id: input.foundReportId } });
      if (!r || r.deletedAt) throw new NotFoundException('Found report not found.');
    }

    const stored = await this.storage.saveImage({
      bytes: input.bytes,
      mimeType: input.mimeType,
      originalName: input.originalName,
    });

    const image = await this.prisma.itemImage.create({
      data: {
        uploadedById: input.userId,
        lostReportId: input.lostReportId,
        foundReportId: input.foundReportId,
        storageKey: stored.storageKey,
        mimeType: stored.mimeType,
        sizeBytes: stored.sizeBytes,
        checksum: stored.checksum,
      },
    });

    // Fire-and-forget pipeline: embed the image, refresh the parent report's text embedding
    // (title/description unchanged but match recompute needs fresh image signals), then re-match.
    await Promise.allSettled([
      this.aiProcessing.enqueueImageEmbedding({ imageId: image.id }),
      this.aiProcessing.enqueueMatch({
        reportType: input.lostReportId ? 'LOST' : 'FOUND',
        reportId: (input.lostReportId ?? input.foundReportId) as string,
      }),
    ]);

    return image;
  }

  async getBytes(id: string, actor: { id: string; role: Role }): Promise<{ bytes: Buffer; mimeType: string }> {
    const image = await this.prisma.itemImage.findUnique({
      where: { id },
      include: {
        lostReport: { select: { userId: true, deletedAt: true } },
        foundReport: { select: { userId: true, deletedAt: true } },
      },
    });
    if (!image || image.deletedAt) throw new NotFoundException('Image not found.');

    const isPublic = image.isPublic;
    const ownerId = image.lostReport?.userId ?? image.foundReport?.userId ?? image.uploadedById;
    const privileged = actor.role === 'ADMIN' || actor.role === 'MODERATOR';
    if (!isPublic && !privileged && ownerId !== actor.id) {
      throw new ForbiddenException('Not allowed to view this image.');
    }

    const bytes = await this.storage.readAsBuffer(image.storageKey);
    return { bytes, mimeType: image.mimeType };
  }
}
