import { Module } from '@nestjs/common';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TokensService } from './tokens.service';
import { PasswordService } from './password.service';
import { JwtAccessStrategy } from './strategies/jwt-access.strategy';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt-access' }),
    JwtModule.register({}), // per-call signing with explicit secrets
  ],
  controllers: [AuthController],
  providers: [AuthService, TokensService, PasswordService, JwtAccessStrategy],
  exports: [TokensService, PasswordService],
})
export class AuthModule {}
