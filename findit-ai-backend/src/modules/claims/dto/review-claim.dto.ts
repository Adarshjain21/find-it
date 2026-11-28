import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { ClaimStatus } from '@prisma/client';

export class ReviewClaimDto {
  @ApiProperty({ enum: [ClaimStatus.APPROVED, ClaimStatus.REJECTED, ClaimStatus.UNDER_REVIEW] })
  @IsEnum([ClaimStatus.APPROVED, ClaimStatus.REJECTED, ClaimStatus.UNDER_REVIEW])
  status!: ClaimStatus;

  @ApiProperty({ required: false })
  @IsOptional() @IsString() @Length(1, 1000)
  rejectionReason?: string;
}

export class HandoverDto {
  @ApiProperty() @IsString() @Length(2, 120) recipientName!: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(2, 60) recipientIdType?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(2, 60) recipientIdNumber?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(2, 200) locationLabel?: string;
  @ApiProperty({ required: false }) @IsOptional() @IsString() @Length(1, 1000) notes?: string;
}
