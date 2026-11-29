import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import type { RequestUser } from '../../common/types/request-user';
import { AIMatchingService } from './ai-matching.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { MatchFeedbackDto } from './dto/match-feedback.dto';
import { RecalculateDto } from './dto/recalculate.dto';

@ApiTags('matches')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai/matches')
export class AIMatchingController {
  constructor(
    private readonly matching: AIMatchingService,
    private readonly ai: AIProcessingService,
  ) {}

  @ApiBearerAuth()
  @Get(':reportId')
  @ApiOperation({ summary: 'List match candidates for a report (same college).' })
  @ApiQuery({ name: 'side', enum: ['LOST', 'FOUND'] })
  list(
    @CurrentUser() user: RequestUser,
    @Param('reportId') reportId: string,
    @Query('side') side: 'LOST' | 'FOUND',
  ) {
    return this.matching.listForReport(user, side ?? 'LOST', reportId);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR, ROLES.USER)
  @Post('recalculate')
  @ApiOperation({ summary: 'Enqueue a recompute for a specific report (same college).' })
  async recalculate(@CurrentUser() user: RequestUser, @Body() dto: RecalculateDto) {
    // Scope check: verify the target report is in the caller's college before enqueueing.
    await this.matching.listForReport(user, dto.reportType, dto.reportId);
    return this.ai.enqueueMatch({ reportType: dto.reportType, reportId: dto.reportId });
  }

  @ApiBearerAuth()
  @Post(':matchId/feedback')
  @ApiOperation({ summary: 'Mark a match as relevant/incorrect.' })
  feedback(
    @CurrentUser() user: RequestUser,
    @Param('matchId') matchId: string,
    @Body() dto: MatchFeedbackDto,
  ) {
    return this.matching.recordFeedback(matchId, user.sub, dto.verdict, dto.comment);
  }
}
