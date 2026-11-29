import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Length, Matches } from 'class-validator';
import { Language } from '@prisma/client';

/**
 * User self-update DTO.
 *
 * NOTE: `collegeId` is intentionally excluded — a student's college is set at
 * signup and immutable thereafter. Moving between colleges would silently
 * reassign their reports, so it must be an admin operation if ever needed.
 */
export class UpdateProfileDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(2, 80)
  displayName?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Matches(/^\+?[1-9]\d{6,14}$/, { message: 'Phone number must be E.164-like.' })
  phoneNumber?: string;

  @ApiProperty({ required: false, enum: Language })
  @IsOptional()
  @IsEnum(Language)
  language?: Language;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(1, 1024)
  avatarUrl?: string;
}
