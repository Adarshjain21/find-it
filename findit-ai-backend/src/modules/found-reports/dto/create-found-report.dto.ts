import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsLatitude,
  IsLongitude,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { Custody, Language } from '@prisma/client';

export class CreateFoundReportDto {
  @ApiProperty() @IsUUID() collegeId!: string;
  @ApiProperty() @IsString() @Length(2, 120) title!: string;
  @ApiProperty() @IsString() @Length(5, 2000) description!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 80) brand?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 80) model?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 60) color?: string;
  @ApiProperty({ required: false, type: Object })
  @IsOptional() @IsObject() attributes?: Record<string, unknown>;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID() foundLocationId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsLatitude() foundLat?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsLongitude() foundLng?: number;

  @ApiProperty({ description: 'ISO-8601' }) @IsDateString() foundAt!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 40) approximateTime?: string;

  @ApiProperty({ required: false, enum: Custody })
  @IsOptional() @IsEnum(Custody)
  custody?: Custody;

  @ApiProperty({ required: false })
  @IsOptional() @IsBoolean()
  depositedWithSecurity?: boolean;

  @ApiProperty({ required: false })
  @IsOptional() @IsString() @Length(1, 60)
  securityNoteNumber?: string;

  @ApiProperty({ required: false, enum: Language })
  @IsOptional() @IsEnum(Language)
  language?: Language;
}
