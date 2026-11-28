import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAMES } from '../../common/queues/queue-names';
import { AIMatchingService } from './ai-matching.service';
import { AIMatchingController } from './ai-matching.controller';
import { MatchProcessor } from './processors/match.processor';
import { AIProcessingModule } from '../ai-processing/ai-processing.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.AI_MATCH }),
    AIProcessingModule,
    NotificationsModule,
  ],
  controllers: [AIMatchingController],
  providers: [AIMatchingService, MatchProcessor],
  exports: [AIMatchingService],
})
export class AIMatchingModule {}
