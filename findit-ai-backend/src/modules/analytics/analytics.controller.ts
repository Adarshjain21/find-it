import { Controller, DefaultValuePipe, Get, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { AnalyticsService } from './analytics.service';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly svc: AnalyticsService) {}

  @Get('overview')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR, ROLES.USER)
  @ApiOperation({ summary: 'Aggregate counts, scoped to caller’s college (super sees all).' })
  overview(@CurrentUser() user: RequestUser, @Query('collegeId') collegeId?: string) {
    return this.svc.overview(user, collegeId);
  }

  @Get('searches-7d')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'Search volume by day over the last 7 days (college-scoped).' })
  searches7d(@CurrentUser() user: RequestUser, @Query('collegeId') collegeId?: string) {
    return this.svc.searchesLast7Days(user, collegeId);
  }

  @Get('top-categories')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'Top item categories by volume (college-scoped).' })
  top(
    @CurrentUser() user: RequestUser,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
  ) {
    return this.svc.topCategories(user, Math.min(50, limit));
  }

  @Get('match-quality')
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @ApiOperation({ summary: 'Match-feedback aggregate (college-scoped).' })
  quality(@CurrentUser() user: RequestUser) {
    return this.svc.matchQuality(user);
  }
}
