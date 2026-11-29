import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCollegeDto, UpdateCollegeDto } from './dto/college.dto';

@Injectable()
export class CollegesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.college.findMany({
      where: { isActive: true },
      orderBy: [{ university: { name: 'asc' } }, { name: 'asc' }],
      select: {
        id: true,
        name: true,
        slug: true,
        timezone: true,
        centroidLat: true,
        centroidLng: true,
        universityId: true,
        university: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  async findBySlugOrId(slugOrId: string) {
    const college = await this.prisma.college.findFirst({
      where: { OR: [{ id: slugOrId }, { slug: slugOrId }] },
      select: {
        id: true,
        name: true,
        slug: true,
        timezone: true,
        centroidLat: true,
        centroidLng: true,
        contactEmail: true,
        contactPhone: true,
        universityId: true,
        university: { select: { id: true, name: true, slug: true } },
      },
    });
    if (!college) throw new NotFoundException('College not found.');
    return college;
  }

  async create(dto: CreateCollegeDto) {
    const existing = await this.prisma.college.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('Slug already in use.');
    return this.prisma.college.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        timezone: dto.timezone ?? 'Asia/Kolkata',
      },
    });
  }

  async update(id: string, dto: UpdateCollegeDto) {
    await this.ensureExists(id);
    return this.prisma.college.update({ where: { id }, data: dto });
  }

  async ensureExists(id: string) {
    const c = await this.prisma.college.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('College not found.');
    return c;
  }
}
