import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ExtractDetailsDto } from './dto/extract-details.dto';
import { AIExtractionsService } from './ai-extractions.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('ai')
export class AIProcessingController {
  constructor(private readonly extractions: AIExtractionsService) {}

  @Post('extract-details')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  @ApiOperation({
    summary: 'AI-assisted field extraction for the reporting form.',
    description:
      'Returns structured fields (category, brand, color, location, date, etc.) extracted from a free-text description. Users must review and edit the result before submission.',
  })
  extractDetails(@Body() dto: ExtractDetailsDto) {
    return this.extractions.extract({
      text: dto.text,
      language: dto.language,
      referenceTimestamp: dto.referenceTimestamp,
      timezone: dto.timezone,
    });
  }
}
