import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AppConfigModule } from '../../config/app-config.module';
import { AppConfigService } from '../../config/app-config.service';
import { QUEUE_NAMES } from './queue-names';

@Global()
@Module({
  imports: [
    BullModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (cfg: AppConfigService) => ({
        connection: {
          host: cfg.redis.host,
          port: cfg.redis.port,
          password: cfg.redis.password,
          db: cfg.redis.db,
          // Fail fast if Redis is unreachable at boot; retry in workers instead of hiding broken config.
          enableReadyCheck: true,
          maxRetriesPerRequest: null,
        },
        defaultJobOptions: {
          attempts: 5,
          backoff: { type: 'exponential', delay: 2000 },
          removeOnComplete: { age: 24 * 3600, count: 1000 },
          removeOnFail: { age: 7 * 24 * 3600 },
        },
      }),
    }),
    BullModule.registerQueue(
      { name: QUEUE_NAMES.AI_EXTRACT },
      { name: QUEUE_NAMES.AI_EMBED_TEXT },
      { name: QUEUE_NAMES.AI_EMBED_IMAGE },
      { name: QUEUE_NAMES.AI_MATCH },
      { name: QUEUE_NAMES.AI_DEDUPE },
      { name: QUEUE_NAMES.NOTIFICATIONS_DELIVER },
      { name: QUEUE_NAMES.ANALYTICS_AGGREGATE },
    ),
  ],
  exports: [BullModule],
})
export class QueuesModule {}
