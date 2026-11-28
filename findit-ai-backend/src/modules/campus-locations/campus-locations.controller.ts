import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CampusLocationsService } from './campus-locations.service';
import { CreateCampusLocationDto, UpdateCampusLocationDto } from './dto/campus-location.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('campus-locations')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campuses/:campusId/locations')
export class CampusLocationsController {
  constructor(private readonly svc: CampusLocationsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List locations for a campus (public).' })
  list(@Param('campusId') campusId: string) {
    return this.svc.list(campusId);
  }

  @ApiBearerAuth()
  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @Post()
  @ApiOperation({ summary: 'Create a campus location (admin).' })
  create(@Param('campusId') campusId: string, @Body() dto: CreateCampusLocationDto) {
    return this.svc.create(campusId, dto);
  }

  @ApiBearerAuth()
  @Roles(ROLES.ADMIN, ROLES.MODERATOR)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a campus location (admin).' })
  update(
    @Param('campusId') campusId: string,
    @Param('id') id: string,
    @Body() dto: UpdateCampusLocationDto,
  ) {
    return this.svc.update(campusId, id, dto);
  }
}
