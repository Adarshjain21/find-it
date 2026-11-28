import { Module } from '@nestjs/common';
import { AISearchService } from './ai-search.service';
import { AISearchController } from './ai-search.controller';
import { AIProcessingModule } from '../ai-processing/ai-processing.module';

@Module({
  imports: [AIProcessingModule],
  controllers: [AISearchController],
  providers: [AISearchService],
  exports: [AISearchService],
})
export class AISearchModule {}
