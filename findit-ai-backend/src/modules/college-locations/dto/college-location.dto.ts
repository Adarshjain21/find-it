import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsLatitude, IsLongitude, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateCollegeLocationDto {
  @ApiProperty() @IsString() @Length(2, 120) name!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug must be kebab-case.' })
  slug!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(0, 500) description?: string;

  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @ApiProperty({ required: false }) @IsOptional() @IsLatitude() lat?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsLongitude() lng?: number;
}

export class UpdateCollegeLocationDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(2, 120) name?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() description?: string;
  @ApiProperty({ required: false, type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  aliases?: string[];

  @ApiProperty({ required: false }) @IsOptional() @IsLatitude() lat?: number;
  @ApiProperty({ required: false }) @IsOptional() @IsLongitude() lng?: number;
}
