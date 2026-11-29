import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, Matches } from 'class-validator';

export class CreateCollegeDto {
  @ApiProperty() @IsString() @Length(2, 120) name!: string;

  @ApiProperty()
  @IsString()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug must be kebab-case.' })
  slug!: string;

  @ApiProperty({ required: false }) @IsOptional() @IsEmail() contactEmail?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(4, 32) contactPhone?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() timezone?: string;
}

export class UpdateCollegeDto {
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(2, 120) name?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsEmail() contactEmail?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(4, 32) contactPhone?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() timezone?: string;
}
