import { Module } from '@nestjs/common';
import { CollegeLocationsService } from './college-locations.service';
import { CollegeLocationsController } from './college-locations.controller';
import { CollegesModule } from '../colleges/colleges.module';

@Module({
  imports: [CollegesModule],
  controllers: [CollegeLocationsController],
  providers: [CollegeLocationsService],
  exports: [CollegeLocationsService],
})
export class CollegeLocationsModule {}
