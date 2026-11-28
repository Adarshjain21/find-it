import { ApiProperty } from '@nestjs/swagger';
import { IsJWT } from 'class-validator';

export class RefreshDto {
  @ApiProperty({ description: 'A valid refresh token previously issued by /auth/login or /auth/refresh.' })
  @IsJWT()
  refreshToken!: string;
}
