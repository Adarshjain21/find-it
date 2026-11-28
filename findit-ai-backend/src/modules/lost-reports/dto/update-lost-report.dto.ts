import { PartialType } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { CreateLostReportDto } from './create-lost-report.dto';
import { ReportStatus } from '@prisma/client';

export class UpdateLostReportDto extends PartialType(CreateLostReportDto) {
  @ApiProperty({ required: false, enum: ReportStatus })
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;
}
