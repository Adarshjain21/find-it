import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { JwtModule } from '@nestjs/jwt';
import { QUEUE_NAMES } from '../../common/queues/queue-names';
import { NotificationsService } from './notifications.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsGateway } from './notifications.gateway';
import { DeliverNotificationProcessor } from './processors/deliver.processor';

@Module({
  imports: [
    BullModule.registerQueue({ name: QUEUE_NAMES.NOTIFICATIONS_DELIVER }),
    JwtModule.register({}),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, NotificationsGateway, DeliverNotificationProcessor],
  exports: [NotificationsService, NotificationsGateway],
})
export class NotificationsModule {}
