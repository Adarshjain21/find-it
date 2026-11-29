import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, Length, Max, Min } from 'class-validator';

export class ImageSearchByTextDto {
  @ApiProperty({ example: 'red backpack with a laptop sticker' })
  @IsString()
  @Length(2, 400)
  text!: string;

  @ApiPropertyOptional({ enum: ['LOST', 'FOUND'] })
  @IsOptional()
  @IsEnum(['LOST', 'FOUND'] as const)
  side?: 'LOST' | 'FOUND';

  @ApiPropertyOptional() @IsOptional() @IsUUID() collegeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;

  @ApiPropertyOptional({ default: 20, maximum: 50 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit = 20;
}
