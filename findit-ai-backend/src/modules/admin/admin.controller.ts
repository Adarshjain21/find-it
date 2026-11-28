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

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly audit: AuditLogsService,
  ) {}

  @Roles(ROLES.ADMIN)
  @Patch('users/:id/role')
  @ApiOperation({ summary: 'Set a user role.' })
  setRole(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: SetRoleDto) {
    return this.admin.setUserRole(actor.sub, id, dto.role);
  }

  @Roles(ROLES.ADMIN)
  @Patch('users/:id/active')
  @ApiOperation({ summary: 'Activate or deactivate a user.' })
  setActive(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: SetActiveDto) {
    return this.admin.setUserActive(actor.sub, id, dto.isActive);
  }

  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @Post('reports/:id/moderate')
  @ApiOperation({ summary: 'Close, reopen, or archive a report.' })
  moderate(@CurrentUser() actor: RequestUser, @Param('id') id: string, @Body() dto: ModerateReportDto) {
    return this.admin.moderateReport(actor.sub, dto.type, id, dto.action);
  }

  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @Get('actions')
  @ApiOperation({ summary: 'Recent admin actions.' })
  actions(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
  ) {
    return this.admin.listAdminActions({ skip, take: Math.min(take, 200) });
  }

  @Roles(ROLES.ADMIN)
  @Get('audit-logs')
  @ApiOperation({ summary: 'Audit log (admin only).' })
  logs(
    @Query('skip', new DefaultValuePipe(0), ParseIntPipe) skip: number,
    @Query('take', new DefaultValuePipe(50), ParseIntPipe) take: number,
    @Query('actorId') actorId?: string,
    @Query('event') event?: string,
  ) {
    return this.audit.recent({ skip, take: Math.min(take, 200), actorId, event });
  }
}
