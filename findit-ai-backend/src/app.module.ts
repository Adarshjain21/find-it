import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { randomUUID } from 'node:crypto';

import { AppConfigModule } from './config/app-config.module';
import { AppConfigService } from './config/app-config.service';
import { PrismaModule } from './prisma/prisma.module';
import { QueuesModule } from './common/queues/queues.module';
import { StorageModule } from './common/storage/storage.module';

// Phase 1
import { HealthModule } from './modules/health/health.module';
// Phase 2
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { CollegesModule } from './modules/colleges/colleges.module';
import { CollegeLocationsModule } from './modules/college-locations/college-locations.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { ItemsModule } from './modules/items/items.module';
import { LostReportsModule } from './modules/lost-reports/lost-reports.module';
import { FoundReportsModule } from './modules/found-reports/found-reports.module';
// Phase 5
import { AIProcessingModule } from './modules/ai-processing/ai-processing.module';
// Phase 6
import { AISearchModule } from './modules/ai-search/ai-search.module';
// Phase 8
import { AIMatchingModule } from './modules/ai-matching/ai-matching.module';
// Phase 9
import { ItemImagesModule } from './modules/item-images/item-images.module';
// Phase 10
import { NotificationsModule } from './modules/notifications/notifications.module';
import { ClaimsModule } from './modules/claims/claims.module';
import { AdminModule } from './modules/admin/admin.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true }),
    AppConfigModule,
    LoggerModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (cfg: AppConfigService) => ({
        pinoHttp: {
          level: cfg.logLevel,
          genReqId: (req) => (req.headers['x-request-id'] as string) ?? randomUUID(),
          customProps: () => ({ service: cfg.appName }),
          transport: cfg.isDev
            ? { target: 'pino-pretty', options: { singleLine: true, translateTime: 'SYS:HH:MM:ss' } }
            : undefined,
          redact: {
            paths: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.password_hash'],
            censor: '[REDACTED]',
          },
        },
      }),
    }),
    ThrottlerModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [AppConfigService],
      useFactory: (cfg: AppConfigService) => [
        { ttl: cfg.rateLimitTtlSeconds * 1000, limit: cfg.rateLimitMax },
      ],
    }),
    PrismaModule,
    QueuesModule,
    StorageModule,
    HealthModule,

    AuthModule,
    UsersModule,
    CollegesModule,
    CollegeLocationsModule,
    CategoriesModule,
    ItemsModule,
    AIProcessingModule,
    LostReportsModule,
    FoundReportsModule,
    AuditLogsModule,
    NotificationsModule,
    AISearchModule,
    AIMatchingModule,
    ItemImagesModule,
    ClaimsModule,
    AdminModule,
    AnalyticsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
