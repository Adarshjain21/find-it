import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES } from '../../common/queues/queue-names';
import type { ExtractJob } from './processors/extraction.processor';
import type { TextEmbedJob } from './processors/text-embedding.processor';
import type { ImageEmbedJob } from './processors/image-embedding.processor';

@Injectable()
export class AIProcessingService {
  private readonly logger = new Logger(AIProcessingService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.AI_EXTRACT) private readonly extractQueue: Queue<ExtractJob>,
    @InjectQueue(QUEUE_NAMES.AI_EMBED_TEXT) private readonly textEmbedQueue: Queue<TextEmbedJob>,
    @InjectQueue(QUEUE_NAMES.AI_EMBED_IMAGE) private readonly imageEmbedQueue: Queue<ImageEmbedJob>,
    @InjectQueue(QUEUE_NAMES.AI_MATCH) private readonly matchQueue: Queue<{ reportType: 'LOST' | 'FOUND'; reportId: string }>,
  ) {}

  async enqueueExtraction(data: ExtractJob): Promise<void> {
    const jobId = `extract-${data.reportType}-${data.reportId}`;
    await this.extractQueue.add('extract', data, {
      jobId,
      attempts: 5,
      backoff: { type: 'exponential', delay: 2000 },
      removeOnComplete: { age: 24 * 3600, count: 1000 },
      removeOnFail: { age: 7 * 24 * 3600 },
    });
    this.logger.log({ jobId }, 'Extraction job enqueued');
  }

  async enqueueTextEmbedding(data: TextEmbedJob): Promise<void> {
    const jobId = `embed-text-${data.sourceType}-${data.sourceId}`;
    await this.textEmbedQueue.add('embed-text', data, {
      jobId,
      attempts: 5,
      backoff: { type: 'exponential', delay: 2000 },
    });
    this.logger.log({ jobId }, 'Text embedding job enqueued');
  }

  async enqueueImageEmbedding(data: ImageEmbedJob): Promise<void> {
    const jobId = `embed-image-${data.imageId}`;
    await this.imageEmbedQueue.add('embed-image', data, {
      jobId,
      attempts: 5,
      backoff: { type: 'exponential', delay: 2000 },
    });
    this.logger.log({ jobId }, 'Image embedding job enqueued');
  }

  async enqueueMatch(data: { reportType: 'LOST' | 'FOUND'; reportId: string }): Promise<void> {
    const jobId = `match-${data.reportType}-${data.reportId}`;
    await this.matchQueue.add('match', data, {
      jobId,
      attempts: 3,
      backoff: { type: 'exponential', delay: 3000 },
    });
    this.logger.log({ jobId }, 'Match job enqueued');
  }
}
