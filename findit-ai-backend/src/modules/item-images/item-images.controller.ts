import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { ItemImagesService } from './item-images.service';

@ApiTags('item-images')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('item-images')
export class ItemImagesController {
  constructor(private readonly svc: ItemImagesService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Upload an image for a lost or found report (owner only).' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        lostReportId: { type: 'string', format: 'uuid' },
        foundReportId: { type: 'string', format: 'uuid' },
      },
    },
  })
  upload(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('lostReportId') lostReportId?: string,
    @Query('foundReportId') foundReportId?: string,
  ) {
    if (!file) throw new BadRequestException('Missing file.');
    return this.svc.upload({
      userId: user.sub,
      bytes: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
      lostReportId,
      foundReportId,
    });
  }

  @Get(':id/content')
  @ApiOperation({ summary: 'Stream an image back (respects public/private flags).' })
  async stream(@CurrentUser() user: RequestUser, @Param('id') id: string, @Res() res: Response) {
    const { bytes, mimeType } = await this.svc.getBytes(id, { id: user.sub, role: user.role });
    res.setHeader('content-type', mimeType);
    res.setHeader('cache-control', 'private, max-age=60');
    res.end(bytes);
  }
}
