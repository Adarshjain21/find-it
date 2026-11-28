import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AppConfigService } from '../../../config/app-config.service';
import { TokensService } from '../tokens.service';
import type { RequestUser } from '../../../common/types/request-user';
import type { Role } from '../../../common/constants/roles';

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt-access') {
  constructor(cfg: AppConfigService, private readonly tokens: TokensService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: cfg.jwt.accessSecret,
    });
  }

  async validate(payload: { sub: string; email: string; role: Role }): Promise<RequestUser> {
    if (!payload?.sub) throw new UnauthorizedException('Invalid token payload.');
    return this.tokens.validateAccessClaims(payload);
  }
}
