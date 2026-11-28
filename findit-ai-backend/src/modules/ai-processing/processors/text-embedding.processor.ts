import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../common/queues/queue-names';
import { PrismaService } from '../../../prisma/prisma.service';
import { ItemEmbeddingsService } from '../item-embeddings.service';

export interface TextEmbedJob {
  sourceType: 'LOST_REPORT' | 'FOUND_REPORT' | 'ITEM';
  sourceId: string;
}

@Injectable()
@Processor(QUEUE_NAMES.AI_EMBED_TEXT, { concurrency: 2 })
export class TextEmbeddingProcessor extends WorkerHost {
  private readonly logger = new Logger(TextEmbeddingProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: ItemEmbeddingsService,
  ) {
    super();
  }

  async process(job: Job<TextEmbedJob>): Promise<void> {
    const { sourceType, sourceId } = job.data;
    const text = await this.buildText(sourceType, sourceId);
    if (!text) {
      this.logger.warn({ sourceType, sourceId }, 'Skipping embedding: source missing/empty');
      return;
    }
    await this.embeddings.upsert(sourceType, sourceId, text);
  }

  private async buildText(sourceType: TextEmbedJob['sourceType'], sourceId: string): Promise<string | null> {
    if (sourceType === 'LOST_REPORT') {
      const r = await this.prisma.lostReport.findUnique({
        where: { id: sourceId },
        include: { item: { include: { category: true } } },
      });
      if (!r || r.deletedAt) return null;
      return this.compose(r.item.title, r.description, r.item);
    }
    if (sourceType === 'FOUND_REPORT') {
      const r = await this.prisma.foundReport.findUnique({
        where: { id: sourceId },
        include: { item: { include: { category: true } } },
      });
      if (!r || r.deletedAt) return null;
      return this.compose(r.item.title, r.description, r.item);
    }
    const i = await this.prisma.item.findUnique({ where: { id: sourceId }, include: { category: true } });
    if (!i || i.deletedAt) return null;
    return this.compose(i.title, i.description ?? '', i);
  }

  private compose(
    title: string,
    description: string,
    item: { brand: string | null; model: string | null; color: string | null; category?: { name: string } | null },
  ): string {
    const parts = [title, description];
    if (item.brand) parts.push(`Brand: ${item.brand}`);
    if (item.model) parts.push(`Model: ${item.model}`);
    if (item.color) parts.push(`Color: ${item.color}`);
    if (item.category?.name) parts.push(`Category: ${item.category.name}`);
    return parts.filter(Boolean).join('. ');
  }
}
