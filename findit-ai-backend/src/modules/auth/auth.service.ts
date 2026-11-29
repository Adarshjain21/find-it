import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { PasswordService } from './password.service';
import { TokensService, IssuedTokens } from './tokens.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Language, UserRole } from '@prisma/client';

export interface AuthenticatedPayload {
  user: {
    id: string;
    email: string;
    role: UserRole;
    displayName: string | null;
    collegeId: string | null;
  };
  tokens: IssuedTokens;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly password: PasswordService,
    private readonly tokens: TokensService,
  ) {}

  async register(
    dto: RegisterDto,
    context: { userAgent?: string; ip?: string },
  ): Promise<AuthenticatedPayload> {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (existing) throw new ConflictException('Email already registered.');

    // collegeId is required on signup — students must belong to a college.
    const college = await this.prisma.college.findUnique({ where: { id: dto.collegeId } });
    if (!college || !college.isActive) throw new BadRequestException('Unknown or inactive college.');

    const hash = await this.password.hash(dto.password);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash: hash,
        role: UserRole.USER,
        collegeId: dto.collegeId,
        profile: {
          create: {
            displayName: dto.displayName,
            language: Language.en,
          },
        },
      },
      include: { profile: true },
    });

    const tokens = await this.tokens.issueForUser(
      { id: user.id, email: user.email, role: user.role as unknown as 'USER' },
      context,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        displayName: user.profile?.displayName ?? null,
        collegeId: user.collegeId,
      },
      tokens,
    };
  }

  async login(dto: LoginDto, context: { userAgent?: string; ip?: string }): Promise<AuthenticatedPayload> {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: { profile: true },
    });
    if (!user || user.deletedAt || !user.isActive) {
      // Uniform error to prevent user enumeration.
      throw new UnauthorizedException('Invalid credentials.');
    }
    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      throw new UnauthorizedException('Account temporarily locked.');
    }

    const ok = await this.password.verify(user.passwordHash, dto.password);
    if (!ok) {
      this.logger.warn({ userId: user.id }, 'Failed login attempt');
      throw new UnauthorizedException('Invalid credentials.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = await this.tokens.issueForUser(
      { id: user.id, email: user.email, role: user.role as unknown as 'USER' },
      context,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        displayName: user.profile?.displayName ?? null,
        collegeId: user.collegeId,
      },
      tokens,
    };
  }

  refresh(refreshToken: string, context: { userAgent?: string; ip?: string }): Promise<IssuedTokens> {
    return this.tokens.rotate(refreshToken, context);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revoke(refreshToken);
  }
}
