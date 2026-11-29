import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CollegesService } from './colleges.service';
import { CreateCollegeDto, UpdateCollegeDto } from './dto/college.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('colleges')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('colleges')
export class CollegesController {
  constructor(private readonly colleges: CollegesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List active colleges (public).' })
  list() {
    return this.colleges.list();
  }

  @Public()
  @Get(':slugOrId')
  @ApiOperation({ summary: 'Get a college by slug or UUID (public).' })
  get(@Param('slugOrId') slugOrId: string) {
    return this.colleges.findBySlugOrId(slugOrId);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a college (platform super-admin only).' })
  create(@Body() dto: CreateCollegeDto) {
    return this.colleges.create(dto);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a college (platform super-admin only).' })
  update(@Param('id') id: string, @Body() dto: UpdateCollegeDto) {
    return this.colleges.update(id, dto);
  }
}
