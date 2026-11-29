import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { createHash, randomUUID } from 'node:crypto';
import { AppConfigService } from '../../config/app-config.service';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequestUser } from '../../common/types/request-user';
import type { Role } from '../../common/constants/roles';

export interface IssuedTokens {
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: Date;
  refreshExpiresAt: Date;
}

interface AccessTokenClaims {
  sub: string;
  email: string;
  role: Role;
}

interface RefreshTokenClaims {
  sub: string;
  email: string;
  role: Role;
  tokenId: string;
  familyId: string;
}

@Injectable()
export class TokensService {
  private readonly logger = new Logger(TokensService.name);

  constructor(
    private readonly jwt: JwtService,
    private readonly cfg: AppConfigService,
    private readonly prisma: PrismaService,
  ) {}

  private hashToken(raw: string): string {
    return createHash('sha256').update(raw).digest('hex');
  }

  async issueForUser(
    user: { id: string; email: string; role: Role },
    context: { userAgent?: string; ip?: string } = {},
    familyId?: string,
  ): Promise<IssuedTokens> {
    const { accessTtlSeconds, refreshTtlSeconds, accessSecret, refreshSecret } = this.cfg.jwt;
    const now = Date.now();
    const accessExpiresAt = new Date(now + accessTtlSeconds * 1000);
    const refreshExpiresAt = new Date(now + refreshTtlSeconds * 1000);
    const tokenId = randomUUID();
    const nextFamilyId = familyId ?? randomUUID();

    const accessClaims: AccessTokenClaims = { sub: user.id, email: user.email, role: user.role };
    const refreshClaims: RefreshTokenClaims = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenId,
      familyId: nextFamilyId,
    };

    const accessToken = await this.jwt.signAsync(accessClaims, {
      secret: accessSecret,
      expiresIn: accessTtlSeconds,
    });
    const refreshToken = await this.jwt.signAsync(refreshClaims, {
      secret: refreshSecret,
      expiresIn: refreshTtlSeconds,
    });

    await this.prisma.refreshToken.create({
      data: {
        id: tokenId,
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        familyId: nextFamilyId,
        expiresAt: refreshExpiresAt,
        userAgent: context.userAgent?.slice(0, 255),
        ipAddress: context.ip?.slice(0, 45),
      },
    });

    return { accessToken, refreshToken, accessExpiresAt, refreshExpiresAt };
  }

  async rotate(
    refreshToken: string,
    context: { userAgent?: string; ip?: string },
  ): Promise<IssuedTokens> {
    const { refreshSecret } = this.cfg.jwt;
    let claims: RefreshTokenClaims;
    try {
      claims = await this.jwt.verifyAsync<RefreshTokenClaims>(refreshToken, { secret: refreshSecret });
    } catch {
      throw new UnauthorizedException('Invalid refresh token.');
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { id: claims.tokenId },
    });
    if (!stored || stored.userId !== claims.sub) {
      throw new UnauthorizedException('Refresh token not recognised.');
    }
    if (stored.revokedAt) {
      // Replay detected: revoke the entire family.
      await this.revokeFamily(stored.familyId, 'reuse-detected');
      throw new UnauthorizedException('Refresh token was revoked (possible replay).');
    }
    if (stored.expiresAt.getTime() < Date.now()) {
      throw new UnauthorizedException('Refresh token expired.');
    }
    if (stored.tokenHash !== this.hashToken(refreshToken)) {
      await this.revokeFamily(stored.familyId, 'hash-mismatch');
      throw new UnauthorizedException('Refresh token integrity check failed.');
    }

    // Rotate within the same family.
    const newTokens = await this.issueForUser(
      { id: claims.sub, email: claims.email, role: claims.role },
      context,
      claims.familyId,
    );

    await this.prisma.refreshToken.update({
      where: { id: stored.id },
      data: {
        revokedAt: new Date(),
        replacedBy: (
          await this.prisma.refreshToken.findFirst({
            where: { familyId: claims.familyId, id: { not: stored.id } },
            orderBy: { issuedAt: 'desc' },
          })
        )?.id,
      },
    });

    return newTokens;
  }

  async revoke(refreshToken: string): Promise<void> {
    try {
      const claims = await this.jwt.verifyAsync<RefreshTokenClaims>(refreshToken, {
        secret: this.cfg.jwt.refreshSecret,
      });
      await this.prisma.refreshToken
        .update({ where: { id: claims.tokenId }, data: { revokedAt: new Date() } })
        .catch(() => undefined);
    } catch {
      // Silent – logout is idempotent even for bogus tokens.
    }
  }

  async revokeFamily(familyId: string, reason: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    this.logger.warn({ familyId, reason }, 'Refresh token family revoked');
  }

  async validateAccessClaims(claims: AccessTokenClaims): Promise<RequestUser> {
    const user = await this.prisma.user.findUnique({ where: { id: claims.sub } });
    if (!user || !user.isActive || user.deletedAt) {
      throw new UnauthorizedException('User inactive.');
    }
    return {
      sub: user.id,
      email: user.email,
      role: user.role as Role,
      collegeId: user.collegeId,
    };
  }
}
