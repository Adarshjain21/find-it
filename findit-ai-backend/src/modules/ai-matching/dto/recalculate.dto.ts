import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID } from 'class-validator';

export class RecalculateDto {
  @ApiProperty({ enum: ['LOST', 'FOUND'] })
  @IsEnum(['LOST', 'FOUND'] as const)
  reportType!: 'LOST' | 'FOUND';

  @ApiProperty()
  @IsUUID()
  reportId!: string;
}
