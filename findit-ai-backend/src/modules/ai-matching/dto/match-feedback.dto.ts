import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';

export class MatchFeedbackDto {
  @ApiProperty({ enum: ['RELEVANT', 'INCORRECT', 'UNSURE'] })
  @IsEnum(['RELEVANT', 'INCORRECT', 'UNSURE'] as const)
  verdict!: 'RELEVANT' | 'INCORRECT' | 'UNSURE';

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @Length(1, 500)
  comment?: string;
}
