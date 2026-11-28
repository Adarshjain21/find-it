import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, Length } from 'class-validator';

export class CreateClaimDto {
  @ApiProperty() @IsUUID() foundReportId!: string;

  @ApiProperty({
    description: 'Why you believe this item is yours. Do NOT include sensitive numbers; attach those as private evidence.',
    minLength: 10,
    maxLength: 2000,
  })
  @IsString() @Length(10, 2000)
  rationale!: string;
}
