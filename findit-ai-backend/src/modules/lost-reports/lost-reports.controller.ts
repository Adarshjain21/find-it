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
import { LostReportsService } from './lost-reports.service';
import { CreateLostReportDto } from './dto/create-lost-report.dto';
import { UpdateLostReportDto } from './dto/update-lost-report.dto';
import { ListLostReportsQuery } from './dto/list-lost-reports.query';

@ApiTags('lost-reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('lost-reports')
export class LostReportsController {
  constructor(private readonly svc: LostReportsService) {}

  @ApiBearerAuth()
  @Get()
  @ApiOperation({ summary: 'List lost reports (scoped to the caller’s college).' })
  list(@CurrentUser() user: RequestUser, @Query() q: ListLostReportsQuery) {
    return this.svc.list(user, q);
  }

  @ApiBearerAuth()
  @Get(':id')
  @ApiOperation({ summary: 'Get a lost report by id (must belong to caller’s college).' })
  get(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.svc.getById(user, id);
  }

  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Create a new lost report (locked to caller’s college).' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateLostReportDto) {
    return this.svc.create(user, dto);
  }

  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Update a lost report (owner / admin / moderator, same college).' })
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateLostReportDto,
  ) {
    return this.svc.update(id, user, dto);
  }

  @ApiBearerAuth()
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft-delete / close a lost report (owner / admin / moderator, same college).' })
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.svc.softDelete(id, user);
  }
}
