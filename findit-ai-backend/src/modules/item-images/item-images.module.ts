import { Module } from '@nestjs/common';
import { ItemImagesService } from './item-images.service';
import { ItemImagesController } from './item-images.controller';
import { AIProcessingModule } from '../ai-processing/ai-processing.module';

@Module({
  imports: [AIProcessingModule],
  controllers: [ItemImagesController],
  providers: [ItemImagesService],
  exports: [ItemImagesService],
})
export class ItemImagesModule {}
