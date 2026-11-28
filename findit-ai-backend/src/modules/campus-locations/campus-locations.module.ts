import { Module } from '@nestjs/common';
import { CampusLocationsService } from './campus-locations.service';
import { CampusLocationsController } from './campus-locations.controller';
import { CampusesModule } from '../campuses/campuses.module';

@Module({
  imports: [CampusesModule],
  controllers: [CampusLocationsController],
  providers: [CampusLocationsService],
  exports: [CampusLocationsService],
})
export class CampusLocationsModule {}
