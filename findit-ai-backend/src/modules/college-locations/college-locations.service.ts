import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCollegeLocationDto, UpdateCollegeLocationDto } from './dto/college-location.dto';
import { CollegesService } from '../colleges/colleges.service';
import type { RequestUser } from '../../common/types/request-user';
import { assertSameCollege } from '../../common/scope/college-scope';

@Injectable()
export class CollegeLocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly colleges: CollegesService,
  ) {}

  async list(collegeId: string) {
    await this.colleges.ensureExists(collegeId);
    return this.prisma.collegeLocation.findMany({
      where: { collegeId, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, aliases: true, lat: true, lng: true, description: true },
    });
  }

  async create(actor: RequestUser, collegeId: string, dto: CreateCollegeLocationDto) {
    await this.colleges.ensureExists(collegeId);
    // Only SUPER_ADMIN can add a location to a college other than their own.
    assertSameCollege(actor, collegeId);
    const exists = await this.prisma.collegeLocation.findUnique({
      where: { collegeId_slug: { collegeId, slug: dto.slug } },
    });
    if (exists) throw new ConflictException('Location slug already exists for this college.');

    const row = await this.prisma.collegeLocation.create({
      data: {
        collegeId,
        name: dto.name,
        slug: dto.slug,
        description: dto.description,
        aliases: dto.aliases ?? [],
        lat: dto.lat,
        lng: dto.lng,
      },
    });
    if (dto.lat != null && dto.lng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE college_locations SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lng,
        dto.lat,
        row.id,
      );
    }
    return row;
  }

  async update(actor: RequestUser, collegeId: string, id: string, dto: UpdateCollegeLocationDto) {
    await this.colleges.ensureExists(collegeId);
    assertSameCollege(actor, collegeId);
    const loc = await this.prisma.collegeLocation.findFirst({ where: { id, collegeId } });
    if (!loc) throw new NotFoundException('Location not found.');

    const updated = await this.prisma.collegeLocation.update({ where: { id }, data: dto });
    if (dto.lat != null && dto.lng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE college_locations SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lng,
        dto.lat,
        id,
      );
    }
    return updated;
  }
}
