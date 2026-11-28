import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { QUEUE_NAMES } from '../../../common/queues/queue-names';
import { PrismaService } from '../../../prisma/prisma.service';
import { AIExtractionsService } from '../ai-extractions.service';

export interface ExtractJob {
  reportType: 'LOST' | 'FOUND';
  reportId: string;
  timezone?: string;
}

@Injectable()
@Processor(QUEUE_NAMES.AI_EXTRACT, { concurrency: 4 })
export class ExtractionProcessor extends WorkerHost {
  private readonly logger = new Logger(ExtractionProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly extractions: AIExtractionsService,
  ) {
    super();
  }

  async process(job: Job<ExtractJob>): Promise<void> {
    const { reportType, reportId, timezone } = job.data;
    this.logger.log({ jobId: job.id, reportType, reportId }, 'Running extraction');

    const report =
      reportType === 'LOST'
        ? await this.prisma.lostReport.findUnique({ where: { id: reportId } })
        : await this.prisma.foundReport.findUnique({ where: { id: reportId } });

    if (!report || report.deletedAt) {
      this.logger.warn({ reportId }, 'Report missing / deleted; skipping extraction');
      return;
    }

    const refTs =
      reportType === 'LOST'
        ? (report as { lostAt: Date }).lostAt.toISOString()
        : (report as { foundAt: Date }).foundAt.toISOString();

    try {
      await this.extractions.extract({
        text: report.description,
        language: (report as { language: 'en' | 'hi' }).language,
        referenceTimestamp: refTs,
        timezone,
        attachTo:
          reportType === 'LOST'
            ? { lostReportId: reportId }
            : { foundReportId: reportId },
      });
    } catch (err) {
      // Let BullMQ retry via configured backoff.
      this.logger.warn({ err, reportId }, 'Extraction attempt failed; will retry');
      throw err;
    }
  }
}
