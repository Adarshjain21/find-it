import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsISO8601, IsOptional, IsString, Length } from 'class-validator';

export class ExtractDetailsDto {
  @ApiProperty({ example: 'I lost my black iPhone near the cafeteria yesterday afternoon' })
  @IsString()
  @Length(2, 4000)
  text!: string;

  @ApiProperty({ required: false, enum: ['en', 'hi', 'auto'] })
  @IsOptional()
  @IsEnum(['en', 'hi', 'auto'] as const)
  language?: 'en' | 'hi' | 'auto';

  @ApiProperty({ required: false, description: 'Reference timestamp to resolve relative dates (ISO-8601).' })
  @IsOptional()
  @IsISO8601()
  referenceTimestamp?: string;

  @ApiProperty({ required: false, description: 'IANA timezone; defaults to the server default.' })
  @IsOptional()
  @IsString()
  @Length(2, 60)
  timezone?: string;
}
