import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
  Query,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { ROLES } from '../../common/constants/roles';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { ClaimsService } from './claims.service';
import { CreateClaimDto } from './dto/create-claim.dto';
import { HandoverDto, ReviewClaimDto } from './dto/review-claim.dto';

@ApiTags('claims')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('claims')
export class ClaimsController {
  constructor(private readonly svc: ClaimsService) {}

  @Post()
  @ApiOperation({ summary: 'Submit a claim against a found report (same college only).' })
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateClaimDto) {
    return this.svc.create(user, dto);
  }

  @Get('mine')
  @ApiOperation({ summary: 'List claims submitted by the current user.' })
  mine(@CurrentUser() user: RequestUser) {
    return this.svc.listMine(user.sub);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Get('pending')
  @ApiOperation({ summary: 'List pending / under-review claims (scoped to caller’s college).' })
  pending(@CurrentUser() user: RequestUser, @Query('includeApproved') includeApproved?: string) {
    return this.svc.listPendingForAdmin(user, includeApproved === 'true');
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a claim (claimant / found-owner / admin, same college).' })
  get(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.svc.get(id, user);
  }

  @Post(':id/evidence')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        evidenceType: { type: 'string', example: 'receipt' },
        description: { type: 'string' },
      },
    },
  })
  @ApiOperation({ summary: 'Upload private verification evidence (claimant only).' })
  uploadEvidence(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('evidenceType') evidenceType?: string,
    @Query('description') description?: string,
  ) {
    if (!file) throw new BadRequestException('Missing file.');
    if (!evidenceType) throw new BadRequestException('evidenceType query parameter is required.');
    return this.svc.uploadEvidence(id, user, {
      bytes: file.buffer,
      mimeType: file.mimetype,
      evidenceType,
      description,
    });
  }

  @Get('evidence/:evidenceId/content')
  @ApiOperation({ summary: 'Stream private evidence (claimant or admin, same college).' })
  async streamEvidence(
    @CurrentUser() user: RequestUser,
    @Param('evidenceId') evidenceId: string,
    @Res() res: Response,
  ) {
    const { bytes, mimeType } = await this.svc.getEvidenceBytes(evidenceId, user);
    res.setHeader('content-type', mimeType);
    res.setHeader('cache-control', 'private, no-store');
    res.end(bytes);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR)
  @Patch(':id/review')
  @ApiOperation({ summary: 'Approve / reject / set under-review (same college).' })
  review(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: ReviewClaimDto,
  ) {
    return this.svc.review(id, user, dto);
  }

  @Roles(ROLES.SUPER_ADMIN, ROLES.ADMIN, ROLES.MODERATOR, ROLES.SECURITY)
  @Post(':id/handover')
  @ApiOperation({ summary: 'Record a physical handover (same college).' })
  handover(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: HandoverDto,
  ) {
    return this.svc.completeHandover(id, user, dto);
  }
}
