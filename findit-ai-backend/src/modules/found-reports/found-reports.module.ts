import { Module } from '@nestjs/common';
import { FoundReportsService } from './found-reports.service';
import { FoundReportsController } from './found-reports.controller';
import { ItemsModule } from '../items/items.module';
import { CollegesModule } from '../colleges/colleges.module';
import { AIProcessingModule } from '../ai-processing/ai-processing.module';

@Module({
  imports: [ItemsModule, CollegesModule, AIProcessingModule],
  controllers: [FoundReportsController],
  providers: [FoundReportsService],
  exports: [FoundReportsService],
})
export class FoundReportsModule {}
