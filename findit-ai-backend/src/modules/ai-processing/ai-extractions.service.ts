import { createHash } from 'node:crypto';
import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AIServiceClient, ExtractResponse } from './ai-service.client';

export interface ExtractAndPersistInput {
  text: string;
  language?: 'en' | 'hi' | 'auto';
  referenceTimestamp?: string;
  timezone?: string;
  attachTo?: { lostReportId?: string; foundReportId?: string };
}

@Injectable()
export class AIExtractionsService {
  private readonly logger = new Logger(AIExtractionsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AIServiceClient,
  ) {}

  /** Call the AI service, optionally persist the result, and return it. */
  async extract(input: ExtractAndPersistInput): Promise<ExtractResponse> {
    let resp: ExtractResponse;
    try {
      resp = await this.ai.extract({
        text: input.text,
        language: input.language,
        referenceTimestamp: input.referenceTimestamp,
        timezone: input.timezone,
      });
    } catch (err) {
      // Allow upstream to degrade in Phase 7 (hybrid search fallback). For
      // direct /extract-details we surface a 503 so the UI can retry.
      this.logger.warn({ err }, 'AI extract failed');
      throw err instanceof ServiceUnavailableException
        ? err
        : new ServiceUnavailableException('AI service unavailable');
    }

    if (input.attachTo?.lostReportId || input.attachTo?.foundReportId) {
      await this.persist(input.text, resp, input.attachTo);
    }
    return resp;
  }

  private async persist(
    text: string,
    resp: ExtractResponse,
    attachTo: { lostReportId?: string; foundReportId?: string },
  ): Promise<void> {
    const inputHash = createHash('sha256').update(text).digest('hex');
    await this.prisma.aIExtraction.upsert({
      where: attachTo.lostReportId
        ? { lostReportId_modelName_modelVersion: {
            lostReportId: attachTo.lostReportId,
            modelName: resp.model_name,
            modelVersion: resp.model_version,
          } }
        : { foundReportId_modelName_modelVersion: {
            foundReportId: attachTo.foundReportId!,
            modelName: resp.model_name,
            modelVersion: resp.model_version,
          } },
      update: {
        rawOutput: resp as unknown as object,
        extracted: resp.extracted as unknown as object,
        inputHash,
        latencyMs: resp.latency_ms,
      },
      create: {
        lostReportId: attachTo.lostReportId,
        foundReportId: attachTo.foundReportId,
        inputHash,
        rawOutput: resp as unknown as object,
        extracted: resp.extracted as unknown as object,
        modelName: resp.model_name,
        modelVersion: resp.model_version,
        latencyMs: resp.latency_ms,
      },
    });
  }
}
