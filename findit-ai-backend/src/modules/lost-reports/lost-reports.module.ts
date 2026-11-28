import { Module } from '@nestjs/common';
import { LostReportsService } from './lost-reports.service';
import { LostReportsController } from './lost-reports.controller';
import { ItemsModule } from '../items/items.module';
import { CampusesModule } from '../campuses/campuses.module';
import { AIProcessingModule } from '../ai-processing/ai-processing.module';

@Module({
  imports: [ItemsModule, CampusesModule, AIProcessingModule],
  controllers: [LostReportsController],
  providers: [LostReportsService],
  exports: [LostReportsService],
})
export class LostReportsModule {}
