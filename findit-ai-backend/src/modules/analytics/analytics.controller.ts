import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}

  @Get('overview')
  @Roles(ROLES.ADMIN, ROLES.MODERATOR, ROLES.USER)
  @ApiOperation({ summary: 'Aggregate counts (lost / found / matches / returned).' })
  overview(@Query('campusId') campusId?: string) {
    return this.svc.overview(campusId);
  }

  @Get('searches-7d')
  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'Search volume by day over the last 7 days.' })
  searches7d(@Query('campusId') campusId?: string) {
    return this.svc.searchesLast7Days(campusId);
  }

  @Get('top-categories')
  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'Top item categories by volume.' })
  top(@Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number) {
    return this.svc.topCategories(Math.min(50, limit));
  }

  @Get('match-quality')
  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'User match-feedback aggregate (precision proxy).' })
  quality() {
    return this.svc.matchQuality();
  }
}
