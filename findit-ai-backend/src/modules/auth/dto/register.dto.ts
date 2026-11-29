import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, Length, Matches, MinLength, IsUUID } from 'class-validator';

export class RegisterDto {
  @ApiProperty({ example: 'alice@demo.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'ChangeMe!123', minLength: 10 })
  @IsString()
  @MinLength(10)
  @Matches(/[A-Z]/, { message: 'Password must contain an uppercase letter.' })
  @Matches(/[a-z]/, { message: 'Password must contain a lowercase letter.' })
  @Matches(/[0-9]/, { message: 'Password must contain a digit.' })
  password!: string;

  @ApiProperty({ example: 'Alice Student' })
  @IsString()
  @Length(2, 80)
  displayName!: string;

  @ApiProperty({
    description: 'The college this student belongs to. Required for all signups.',
    example: '00000000-0000-0000-0000-000000000000',
  })
  @IsUUID()
  collegeId!: string;
}
