import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCampusLocationDto, UpdateCampusLocationDto } from './dto/campus-location.dto';
import { CampusesService } from '../campuses/campuses.service';

@Injectable()
export class CampusLocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly campuses: CampusesService,
  ) {}

  async list(campusId: string) {
    await this.campuses.ensureExists(campusId);
    return this.prisma.campusLocation.findMany({
      where: { campusId, isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, aliases: true, lat: true, lng: true, description: true },
    });
  }

  async create(campusId: string, dto: CreateCampusLocationDto) {
    await this.campuses.ensureExists(campusId);
    const exists = await this.prisma.campusLocation.findUnique({
      where: { campusId_slug: { campusId, slug: dto.slug } },
    });
    if (exists) throw new ConflictException('Location slug already exists for this campus.');

    const row = await this.prisma.campusLocation.create({
      data: {
        campusId,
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
        `UPDATE campus_locations SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lng,
        dto.lat,
        row.id,
      );
    }
    return row;
  }

  async update(campusId: string, id: string, dto: UpdateCampusLocationDto) {
    await this.campuses.ensureExists(campusId);
    const loc = await this.prisma.campusLocation.findFirst({ where: { id, campusId } });
    if (!loc) throw new NotFoundException('Location not found.');

    const updated = await this.prisma.campusLocation.update({ where: { id }, data: dto });
    if (dto.lat != null && dto.lng != null) {
      await this.prisma.$executeRawUnsafe(
        `UPDATE campus_locations SET geom = ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography WHERE id = $3::uuid`,
        dto.lng,
        dto.lat,
        id,
      );
    }
    return updated;
  }
}
