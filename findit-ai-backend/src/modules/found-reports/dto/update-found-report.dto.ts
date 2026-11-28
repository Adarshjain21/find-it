import { PartialType, ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CreateFoundReportDto } from './create-found-report.dto';
import { ReportStatus } from '@prisma/client';

export class UpdateFoundReportDto extends PartialType(CreateFoundReportDto) {
  @ApiProperty({ required: false, enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;
}
