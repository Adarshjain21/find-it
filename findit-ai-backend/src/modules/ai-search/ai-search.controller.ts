import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Public } from '../../common/decorators/public.decorator';
import { AiSearchDto } from './dto/search.dto';
import { ImageSearchByTextDto } from './dto/image-search.dto';
import { AISearchService } from './ai-search.service';

@ApiTags('ai-search')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai')
export class AISearchController {
  constructor(private readonly svc: AISearchService) {}

  @Public()
  @Post('search')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Natural-language search over lost or found reports.',
    description:
      'Hybrid retrieval (BGE-M3 vector + pg_trgm keyword) fused with RRF and reranked by BGE-reranker-v2-m3. Falls back gracefully if the AI service is unavailable.',
  })
  search(@Body() dto: AiSearchDto) {
    return this.svc.search(dto);
  }

  @Public()
  @Post('search/image/text')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Image search by free-text query (CLIP text encoder).' })
  searchByImageText(@Body() dto: ImageSearchByTextDto) {
    return this.svc.searchByImageText({
      text: dto.text,
      side: dto.side,
      campusId: dto.campusId,
      categoryId: dto.categoryId,
      limit: dto.limit,
    });
  }

  @Public()
  @Post('search/image')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Image search by uploaded image (CLIP image encoder).' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
        side: { type: 'string', enum: ['LOST', 'FOUND'] },
        campusId: { type: 'string', format: 'uuid' },
        categoryId: { type: 'string', format: 'uuid' },
        limit: { type: 'integer', default: 20 },
      },
    },
  })
  searchByImage(
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('side') side?: 'LOST' | 'FOUND',
    @Query('campusId') campusId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('limit') limit?: string,
  ) {
    if (!file) throw new BadRequestException('Missing file.');
    return this.svc.searchByImageBytes({
      bytes: file.buffer,
      filename: file.originalname,
      mimeType: file.mimetype,
      side,
      campusId,
      categoryId,
      limit: limit ? Math.min(50, Math.max(1, parseInt(limit, 10) || 20)) : 20,
    });
  }
}
