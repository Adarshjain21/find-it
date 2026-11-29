import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { Public } from '../../common/decorators/public.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('categories')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('categories')
export class CategoriesController {
  constructor(private readonly svc: CategoriesService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List item categories as a tree (public).' })
  tree() {
    return this.svc.listTree();
  }

  @Public()
  @Get(':idOrSlug')
  @ApiOperation({ summary: 'Get a single category by id or slug (public).' })
  get(@Param('idOrSlug') v: string) {
    return this.svc.findByIdOrSlug(v);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN)
  @Post()
  @ApiOperation({ summary: 'Create a category (platform super-admin only).' })
  create(@Body() dto: CreateCategoryDto) {
    return this.svc.create(dto);
  }

  @ApiBearerAuth()
  @Roles(ROLES.SUPER_ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Update a category (platform super-admin only).' })
  update(@Param('id') id: string, @Body() dto: UpdateCategoryDto) {
    return this.svc.update(id, dto);
  }
}
