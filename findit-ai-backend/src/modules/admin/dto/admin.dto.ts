import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEnum } from 'class-validator';
import { UserRole } from '@prisma/client';

export class SetRoleDto {
  @ApiProperty({ enum: UserRole })
  @IsEnum(UserRole)
  role!: UserRole;
}

export class SetActiveDto {
  @ApiProperty()
  @IsBoolean()
  isActive!: boolean;
}

export class ModerateReportDto {
  @ApiProperty({ enum: ['LOST', 'FOUND'] })
  @IsEnum(['LOST', 'FOUND'] as const)
  type!: 'LOST' | 'FOUND';

  @ApiProperty({ enum: ['CLOSE', 'REOPEN', 'ARCHIVE'] })
  @IsEnum(['CLOSE', 'REOPEN', 'ARCHIVE'] as const)
  action!: 'CLOSE' | 'REOPEN' | 'ARCHIVE';
}
