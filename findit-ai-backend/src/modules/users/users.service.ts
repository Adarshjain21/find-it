import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import type { RequestUser } from '../../common/types/request-user';
import { collegeScopeFor } from '../../common/scope/college-scope';

type UserWithProfileAndCollege = {
  id: string;
  email: string;
  role: string;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: Date;
  collegeId: string | null;
  college: { id: string; name: string; slug: string } | null;
  profile: {
    displayName: string;
    phoneNumber: string | null;
    language: string;
    avatarUrl: string | null;
  } | null;
};

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
        college: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!user || user.deletedAt) throw new NotFoundException('User not found.');
    return this.toSafe(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    await this.prisma.userProfile.upsert({
      where: { userId },
      update: {
        displayName: dto.displayName,
        phoneNumber: dto.phoneNumber,
        language: dto.language,
        avatarUrl: dto.avatarUrl,
      },
      create: {
        userId,
        displayName: dto.displayName ?? 'User',
        phoneNumber: dto.phoneNumber,
        language: dto.language ?? 'en',
        avatarUrl: dto.avatarUrl,
      },
    });
    return this.findById(userId);
  }

  async list(actor: RequestUser, opts: { skip: number; take: number }) {
    const scoped = collegeScopeFor(actor);
    const where = {
      deletedAt: null,
      ...(scoped === null ? {} : { collegeId: scoped }),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
        include: {
          profile: true,
          college: { select: { id: true, name: true, slug: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);
    return { total, items: items.map((u) => this.toSafe(u)) };
  }

  private toSafe(user: UserWithProfileAndCollege) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
      collegeId: user.collegeId,
      college: user.college ?? null,
      profile: user.profile
        ? {
            displayName: user.profile.displayName,
            phoneNumber: user.profile.phoneNumber,
            language: user.profile.language,
            avatarUrl: user.profile.avatarUrl,
          }
        : null,
    };
  }
}
