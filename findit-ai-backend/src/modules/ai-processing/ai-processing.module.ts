import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '../../common/queues/queue-names';
import { AIServiceClient } from './ai-service.client';
import { AIExtractionsService } from './ai-extractions.service';
import { AIProcessingService } from './ai-processing.service';
import { AIProcessingController } from './ai-processing.controller';
import { ExtractionProcessor } from './processors/extraction.processor';
import { ItemEmbeddingsService } from './item-embeddings.service';
import { TextEmbeddingProcessor } from './processors/text-embedding.processor';
import { ImageEmbeddingsService } from './image-embeddings.service';
import { ImageEmbeddingProcessor } from './processors/image-embedding.processor';

@Module({
  imports: [
    BullModule.registerQueue(
      { name: QUEUE_NAMES.AI_EXTRACT },
      { name: QUEUE_NAMES.AI_EMBED_TEXT },
      { name: QUEUE_NAMES.AI_EMBED_IMAGE },
      { name: QUEUE_NAMES.AI_MATCH },
    ),
  ],
  controllers: [AIProcessingController],
  providers: [
    AIServiceClient,
    AIExtractionsService,
    ItemEmbeddingsService,
    ImageEmbeddingsService,
    AIProcessingService,
    ExtractionProcessor,
    TextEmbeddingProcessor,
    ImageEmbeddingProcessor,
  ],
  exports: [
    AIServiceClient,
    AIExtractionsService,
    ItemEmbeddingsService,
    ImageEmbeddingsService,
    AIProcessingService,
  ],
})
export class AIProcessingModule {}
