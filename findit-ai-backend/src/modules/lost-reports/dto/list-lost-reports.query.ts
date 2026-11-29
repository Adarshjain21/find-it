import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { ReportStatus } from '@prisma/client';

export class ListLostReportsQuery {
  @ApiPropertyOptional() @IsOptional() @IsUUID() collegeId?: string;
  @ApiPropertyOptional({ enum: ['true'] }) @IsOptional() @IsIn(['true']) mine?: 'true';
  @ApiPropertyOptional() @IsOptional() @IsUUID() categoryId?: string;
  @ApiPropertyOptional({ enum: ReportStatus }) @IsOptional() @IsEnum(ReportStatus) status?: ReportStatus;
  @ApiPropertyOptional() @IsOptional() @IsDateString() lostFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() lostTo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() q?: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(0)
  skip = 0;

  @ApiPropertyOptional({ default: 20, maximum: 100 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100)
  take = 20;
}
