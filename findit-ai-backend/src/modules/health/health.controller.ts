import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  HealthCheck,
  HealthCheckService,
  HealthIndicatorResult,
} from '@nestjs/terminus';
import { PrismaService } from '../../prisma/prisma.service';
import { AppConfigService } from '../../config/app-config.service';
import { Public } from '../../common/decorators/public.decorator';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly prisma: PrismaService,
    private readonly cfg: AppConfigService,
  ) {}

  @Public()
  @Get('live')
  @HealthCheck()
  live() {
    return this.health.check([async () => ({ app: { status: 'up' } }) as HealthIndicatorResult]);
  }

  @Public()
  @Get('ready')
  @HealthCheck()
  ready() {
    return this.health.check([
      async () => {
        try {
          await this.prisma.$queryRaw`SELECT 1`;
          return { database: { status: 'up' } } as HealthIndicatorResult;
        } catch (e) {
          return {
            database: { status: 'down', message: (e as Error).message },
          } as HealthIndicatorResult;
        }
      },
      async () => ({
        config: { status: 'up', env: this.cfg.nodeEnv },
      }) as HealthIndicatorResult,
    ]);
  }
}
