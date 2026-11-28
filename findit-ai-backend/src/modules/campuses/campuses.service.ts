import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCampusDto, UpdateCampusDto } from './dto/campus.dto';

@Injectable()
export class CampusesService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.campus.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        timezone: true,
        centroidLat: true,
        centroidLng: true,
      },
    });
  }

  async findBySlugOrId(slugOrId: string) {
    const campus = await this.prisma.campus.findFirst({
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
      },
    });
    if (!campus) throw new NotFoundException('Campus not found.');
    return campus;
  }

  async create(dto: CreateCampusDto) {
    const existing = await this.prisma.campus.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('Slug already in use.');
    return this.prisma.campus.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        contactEmail: dto.contactEmail,
        contactPhone: dto.contactPhone,
        timezone: dto.timezone ?? 'Asia/Kolkata',
      },
    });
  }

  async update(id: string, dto: UpdateCampusDto) {
    await this.ensureExists(id);
    return this.prisma.campus.update({ where: { id }, data: dto });
  }

  async ensureExists(id: string) {
    const c = await this.prisma.campus.findUnique({ where: { id } });
    if (!c) throw new NotFoundException('Campus not found.');
    return c;
  }
}
