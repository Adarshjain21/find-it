import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  async listTree() {
    const rows = await this.prisma.itemCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, icon: true, parentId: true },
    });
    const byParent = new Map<string | null, typeof rows>();
    for (const r of rows) {
      const key = r.parentId ?? null;
      if (!byParent.has(key)) byParent.set(key, []);
      byParent.get(key)!.push(r);
    }
    const build = (parentId: string | null): unknown =>
      (byParent.get(parentId) ?? []).map((n) => ({ ...n, children: build(n.id) }));
    return build(null);
  }

  async findByIdOrSlug(idOrSlug: string) {
    const cat = await this.prisma.itemCategory.findFirst({
      where: { OR: [{ id: idOrSlug }, { slug: idOrSlug }] },
    });
    if (!cat) throw new NotFoundException('Category not found.');
    return cat;
  }

  async create(dto: CreateCategoryDto) {
    if (dto.parentId) {
      const parent = await this.prisma.itemCategory.findUnique({ where: { id: dto.parentId } });
      if (!parent) throw new BadRequestException('Unknown parent category.');
    }
    const existing = await this.prisma.itemCategory.findUnique({ where: { slug: dto.slug } });
    if (existing) throw new ConflictException('Slug already in use.');
    return this.prisma.itemCategory.create({ data: dto });
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const cat = await this.prisma.itemCategory.findUnique({ where: { id } });
    if (!cat) throw new NotFoundException('Category not found.');
    if (dto.parentId === id) throw new BadRequestException('A category cannot be its own parent.');
    return this.prisma.itemCategory.update({ where: { id }, data: dto });
  }
}
