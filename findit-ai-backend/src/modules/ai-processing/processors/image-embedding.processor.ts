import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../common/queues/queue-names';
import { ImageEmbeddingsService } from '../image-embeddings.service';

export interface ImageEmbedJob {
  imageId: string;
}

@Injectable()
@Processor(QUEUE_NAMES.AI_EMBED_IMAGE, { concurrency: 2 })
export class ImageEmbeddingProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageEmbeddingProcessor.name);

  constructor(private readonly svc: ImageEmbeddingsService) {
    super();
  }

  async process(job: Job<ImageEmbedJob>): Promise<void> {
    await this.svc.embedImage(job.data.imageId);
  }
}
