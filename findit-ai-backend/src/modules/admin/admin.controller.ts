import { Body, Controller, DefaultValuePipe, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { AdminService } from './admin.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ModerateReportDto, SetActiveDto, SetRoleDto } from './dto/admin.dto';
import { collegeScopeFor } from '../../common/scope/college-scope';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly audit: AuditLogsService,
  ) {}

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Set a user role (college ADMIN limited to own college + non-super targets).' })
  setRole(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: SetRoleDto) {
    return this.admin.setUserRole(actor, id, dto.role);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  @Patch('users/:id/active')
  @ApiOperation({ summary: 'Activate / deactivate a user (same college).' })
  setActive(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: SetActiveDto) {
    return this.admin.setUserActive(actor, id, dto.isActive);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Post('reports/:id/moderate')
  @ApiOperation({ summary: 'Close, reopen, or archive a report (same college).' })
  moderate(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: ModerateReportDto) {
    return this.admin.moderateReport(actor, dto.type, id, dto.action);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Get('actions')
  @ApiOperation({ summary: 'Recent admin actions (college-scoped).' })
  actions(
    @CurrentUser() actor: RequestUser,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
  ) {
    return this.admin.listAdminActions(actor, { skip, take: Math.min(take, 200) });
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN)
  @Get('audit-logs')
  @ApiOperation({ summary: 'Audit log (SUPER_ADMIN sees all; college ADMIN sees only own college’s admins).' })
  logs(
    @CurrentUser() actor: RequestUser,
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('actorId') actorId?: string,
    @Query('event') event?: string,
  ) {
    const scoped = collegeScopeFor(actor);
    return this.audit.recent({
      skip,
      take: Math.min(take, 200),
      actorId,
      event,
      scopedCollegeId: scoped ?? undefined,
    });
  }
}
