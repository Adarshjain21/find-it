import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';

export interface UpsertItemInput {
  title: string;
  description?: string;
  categoryId?: string;
  brand?: string;
  model?: string;
  color?: string;
  attributes?: Record<string, unknown>;
}

@Injectable()
export class ItemsService {
  constructor(private readonly prisma: PrismaService) {}

  create(input: UpsertItemInput) {
    return this.prisma.item.create({
      data: {
        title: input.title,
        description: input.description,
        categoryId: input.categoryId,
        brand: input.brand,
        model: input.model,
        color: input.color,
        attributes: (input.attributes ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async get(id: string) {
    const item = await this.prisma.item.findUnique({
      where: { id },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: {
          where: { deletedAt: null },
          select: { id: true, storageKey: true, mimeType: true, width: true, height: true },
        },
      },
    });
    if (!item || item.deletedAt) throw new NotFoundException('Item not found.');
    return item;
  }

  update(id: string, patch: Partial<UpsertItemInput>) {
    return this.prisma.item.update({
      where: { id },
      data: {
        title: patch.title,
        description: patch.description,
        categoryId: patch.categoryId,
        brand: patch.brand,
        model: patch.model,
        color: patch.color,
        attributes: patch.attributes as Prisma.InputJsonValue | undefined,
      },
    });
  }
}
