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
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import type { RequestUser } from '../../common/types/request-user';
import { AiSearchDto } from './dto/search.dto';
import { ImageSearchByTextDto } from './dto/image-search.dto';
import { AISearchService } from './ai-search.service';

@ApiTags('ai-search')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai')
export class AISearchController {
  constructor(private readonly svc: AISearchService) {}

  @Post('search')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Natural-language search scoped to the caller’s college.',
    description:
      'Hybrid retrieval (BGE-M3 vector + pg_trgm keyword) fused with RRF and reranked by BGE-reranker-v2-m3. Falls back gracefully if the AI service is unavailable. Non-SUPER_ADMIN callers see only results from their own college.',
  })
  search(@CurrentUser() user: RequestUser, @Body() dto: AiSearchDto) {
    return this.svc.search(user, dto);
  }

  @Post('search/image/text')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Image search by free-text query, scoped to caller’s college.' })
  searchByImageText(@CurrentUser() user: RequestUser, @Body() dto: ImageSearchByTextDto) {
    return this.svc.searchByImageText(user, {
      text: dto.text,
      side: dto.side,
      collegeId: dto.collegeId,
      categoryId: dto.categoryId,
      limit: dto.limit,
    });
  }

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
        collegeId: { type: 'string', format: 'uuid' },
        categoryId: { type: 'string', format: 'uuid' },
        limit: { type: 'integer', default: 20 },
      },
    },
  })
  searchByImage(
    @CurrentUser() user: RequestUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Query('side') side?: 'LOST' | 'FOUND',
    @Query('collegeId') collegeId?: string,
    @Query('categoryId') categoryId?: string,
    @Query('limit') limit?: string,
  ) {
    if (!file) throw new BadRequestException('Missing file.');
    return this.svc.searchByImageBytes(user, {
      bytes: file.buffer,
      filename: file.originalname,
      mimeType: file.mimetype,
      side,
      collegeId,
      categoryId,
      limit: limit ? Math.min(50, Math.max(1, parseInt(limit, 10) || 20)) : 20,
    });
  }
}
