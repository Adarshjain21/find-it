import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CollegeLocationsService } from './college-locations.service';
import { CreateCollegeLocationDto, UpdateCollegeLocationDto } from './dto/college-location.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('college-locations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('colleges/:collegeId/locations')
export class CollegeLocationsController {
  constructor(private readonly svc: CollegeLocationsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List locations for a college (public).' })
  list(@Param('collegeId') collegeId: string) {
    return this.svc.list(collegeId);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Post()
  @ApiOperation({ summary: 'Create a location in the caller’s college (SUPER_ADMIN may target any).' })
  create(
    @CurrentUser() actor: RequestUser,
    @Param('collegeId') collegeId: string,
    @Body() dto: CreateCollegeLocationDto,
  ) {
    return this.svc.create(actor, collegeId, dto);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a location (caller must belong to the same college).' })
  update(
    @CurrentUser() actor: RequestUser,
    @Param('collegeId') collegeId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCollegeLocationDto,
  ) {
    return this.svc.update(actor, collegeId, id, dto);
  }
}
