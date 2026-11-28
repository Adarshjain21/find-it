import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { profile: { include: { campus: { select: { id: true, name: true, slug: true } } } } },
    });
    if (!user || user.deletedAt) throw new NotFoundException('User not found.');
    return this.toSafe(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.campusId) {
      const campus = await this.prisma.campus.findUnique({ where: { id: dto.campusId } });
      if (!campus) throw new BadRequestException('Unknown campus.');
    }

    await this.prisma.userProfile.upsert({
      where: { userId },
      update: {
        displayName: dto.displayName,
        phoneNumber: dto.phoneNumber,
        language: dto.language,
        campusId: dto.campusId ?? undefined,
        avatarUrl: dto.avatarUrl,
      },
      create: {
        userId,
        displayName: dto.displayName ?? 'User',
        phoneNumber: dto.phoneNumber,
        language: dto.language ?? 'en',
        campusId: dto.campusId,
        avatarUrl: dto.avatarUrl,
      },
    });
    return this.findById(userId);
  }

  async list(opts: { skip: number; take: number }) {
    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
        skip: opts.skip,
        take: opts.take,
        include: { profile: true },
      }),
      this.prisma.user.count({ where: { deletedAt: null } }),
    ]);
    return { total, items: items.map((u) => this.toSafe(u)) };
  }

  private toSafe(user: {
    id: string;
    email: string;
    role: string;
    isActive: boolean;
    isEmailVerified: boolean;
    createdAt: Date;
    profile: {
      displayName: string;
      phoneNumber: string | null;
      language: string;
      campusId: string | null;
      avatarUrl: string | null;
      campus?: { id: string; name: string; slug: string } | null;
    } | null;
  }) {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
      profile: user.profile
        ? {
            displayName: user.profile.displayName,
            phoneNumber: user.profile.phoneNumber,
            language: user.profile.language,
            campusId: user.profile.campusId,
            avatarUrl: user.profile.avatarUrl,
            campus: user.profile.campus ?? null,
          }
        : null,
    };
  }
}
