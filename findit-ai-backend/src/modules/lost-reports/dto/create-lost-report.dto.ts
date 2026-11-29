import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Max,
  Min,
} from 'class-validator';
import { Language } from '@prisma/client';

export class CreateLostReportDto {
  @ApiProperty() @IsUUID() collegeId!: string;
  @ApiProperty() @IsString() @Length(2, 120) title!: string;
  @ApiProperty() @IsString() @Length(5, 2000) description!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID() categoryId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 80) brand?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 80) model?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 60) color?: string;
  @ApiProperty({ required: false, type: Object })
  @IsOptional() @IsObject() attributes?: Record<string, unknown>;

  @ApiProperty({ required: false }) @IsOptional() @IsUUID() lastSeenLocationId?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsLatitude() lastSeenLat?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsLongitude() lastSeenLng?: number;

  @ApiProperty({ description: 'ISO-8601' }) @IsDateString() lostAt!: string;
  @ApiProperty({ required: false, example: 'afternoon' })
  @IsOptional() @IsString() @Length(1, 40)
  approximateTime?: string;

  @ApiProperty({ required: false }) @IsOptional() @IsInt() @Min(0) @Max(100000) rewardOffered?: number;
  @ApiProperty({ required: false, enum: Language }) @IsOptional() @IsEnum(Language) language?: Language;
}
