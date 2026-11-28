import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../common/queues/queue-names';
import { AIMatchingService } from '../ai-matching.service';

export interface MatchJob {
  reportType: 'LOST' | 'FOUND';
  reportId: string;
}

@Injectable()
@Processor(QUEUE_NAMES.AI_MATCH, { concurrency: 2 })
export class MatchProcessor extends WorkerHost {
  private readonly logger = new Logger(MatchProcessor.name);

  constructor(private readonly matching: AIMatchingService) {
    super();
  }

  async process(job: Job<MatchJob>): Promise<void> {
    const written = await this.matching.recomputeForReport(job.data.reportType, job.data.reportId);
    this.logger.log({ jobId: job.id, written }, 'Match job done');
  }
}
