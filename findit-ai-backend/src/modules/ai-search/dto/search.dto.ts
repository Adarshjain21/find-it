import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class AiSearchDto {
  @ApiProperty({ example: 'I lost my black phone near the cafeteria yesterday' })
  @IsString()
  @Length(2, 500)
  query!: string;

  @ApiPropertyOptional({ description: 'Which side to search.', enum: ['LOST', 'FOUND'] })
  @IsOptional()
  @IsEnum(['LOST', 'FOUND'] as const)
  side?: 'LOST' | 'FOUND';

  @ApiPropertyOptional() @IsOptional() @IsUUID() collegeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 20;

  @ApiPropertyOptional({
    description: 'Retrieval mode: "semantic" (vector only), "hybrid" (vector + keyword + rerank). Default: hybrid in Phase 7+, semantic in Phase 6.',
    enum: ['semantic', 'hybrid', 'keyword'],
  })
  @IsOptional()
  @IsEnum(['semantic', 'hybrid', 'keyword'] as const)
  mode?: 'semantic' | 'hybrid' | 'keyword';
}
