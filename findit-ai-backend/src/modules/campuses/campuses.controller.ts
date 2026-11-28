import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CampusesService } from './campuses.service';
import { CreateCampusDto, UpdateCampusDto } from './dto/campus.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('campuses')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('campuses')
export class CampusesController {
  constructor(private readonly campuses: CampusesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active campuses (public).' })
  list() {
    return this.campuses.list();
  }

  @Public()
  @Get(':slugOrId')
  @ApiOperation({ summary: 'Get a campus by slug or UUID (public).' })
  get(@Param('slugOrId') slugOrId: string) {
    return this.campuses.findBySlugOrId(slugOrId);
  }

  @ApiBearerAuth()
  @Roles(ROLES.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a campus (admin).' })
  create(@Body() dto: CreateCampusDto) {
    return this.campuses.create(dto);
  }

  @ApiBearerAuth()
  @Roles(ROLES.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a campus (admin).' })
  update(@Param('id') id: string, @Body() dto: UpdateCampusDto) {
    return this.campuses.update(id, dto);
  }
}
