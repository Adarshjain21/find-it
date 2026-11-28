import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { FoundReportsService } from './found-reports.service';
import { CreateFoundReportDto } from './dto/create-found-report.dto';
import { UpdateFoundReportDto } from './dto/update-found-report.dto';
import { ListFoundReportsQuery } from './dto/list-found-reports.query';

@ApiTags('found-reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('found-reports')
export class FoundReportsController {
  constructor(private readonly svc: FoundReportsService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'List found reports (public).' })
  list(@Query() q: ListFoundReportsQuery) {
    return this.svc.list(q);
  }

  @Public()
  @Get(':id')
  @ApiOperation({ summary: 'Get a found report by id (public).' })
  get(@Param('id') id: string) {
    return this.svc.getById(id);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create a new found report.' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateFoundReportDto) {
    return this.svc.create(user.sub, dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Update a found report (owner / security / moderator / admin).' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateFoundReportDto,
  ) {
    return this.svc.update(id, { id: user.sub, role: user.role }, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete / close a found report.' })
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.svc.softDelete(id, { id: user.sub, role: user.role });
  }
}
