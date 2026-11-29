import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AIServiceClient } from './ai-service.client';
import { StorageService } from '../../common/storage/storage.service';
import { fromPgVectorLiteral, l2Normalize, toPgVectorLiteral } from '../../common/utils/pgvector';

@Injectable()
export class ImageEmbeddingsService {
  private readonly logger = new Logger(ImageEmbeddingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AIServiceClient,
    private readonly storage: StorageService,
  ) {}

  async embedImage(imageId: string): Promise<void> {
    const image = await this.prisma.itemImage.findUnique({ where: { id: imageId } });
    if (!image || image.deletedAt) return;

    const bytes = await this.storage.readAsBuffer(image.storageKey);
    const resp = await this.ai.embedImagesByBytes([
      { buffer: bytes, filename: `${image.id}`, mimeType: image.mimeType },
    ]);
    const raw = resp.embeddings[0];
    const vec = l2Normalize(raw);
    const dim = vec.length;
    const literal = toPgVectorLiteral(vec);

    await this.prisma.$executeRaw`
      INSERT INTO image_embeddings (
        id, image_id, model_name, model_version, dimension, embedding, created_at
      ) VALUES (
        gen_random_uuid(),
        ${image.id}::uuid,
        ${resp.model_name},
        ${resp.model_version},
        ${dim},
        ${literal}::vector,
        NOW()
      )
      ON CONFLICT (image_id, model_name, model_version)
      DO UPDATE SET embedding = EXCLUDED.embedding, dimension = EXCLUDED.dimension
    `;
    this.logger.debug({ imageId: image.id, dim }, 'Image embedding upserted');
  }

  /** Text-to-image: embed query with CLIP text encoder, then cosine over image_embeddings. */
  async searchImagesByText(opts: {
    text: string;
    limit: number;
    collegeId?: string;
    categoryId?: string;
    side?: 'LOST' | 'FOUND';
  }): Promise<{ imageId: string; reportId: string; reportSide: 'LOST' | 'FOUND'; similarity: number }[]> {
    const resp = await this.ai.embedImageText(opts.text);
    const vec = l2Normalize(resp.embeddings[0]);
    return this.searchImagesByVector({ vector: vec, limit: opts.limit, collegeId: opts.collegeId, categoryId: opts.categoryId, side: opts.side });
  }

  async searchImagesByImage(opts: {
    imageId: string;
    limit: number;
    collegeId?: string;
    categoryId?: string;
    side?: 'LOST' | 'FOUND';
  }): Promise<{ imageId: string; reportId: string; reportSide: 'LOST' | 'FOUND'; similarity: number }[]> {
    const vec = await this.getLatestForImage(opts.imageId);
    if (!vec) return [];
    return this.searchImagesByVector({ vector: vec, limit: opts.limit, collegeId: opts.collegeId, categoryId: opts.categoryId, side: opts.side });
  }

  async searchImagesByVector(opts: {
    vector: number[];
    limit: number;
    collegeId?: string;
    categoryId?: string;
    side?: 'LOST' | 'FOUND';
  }): Promise<{ imageId: string; reportId: string; reportSide: 'LOST' | 'FOUND'; similarity: number }[]> {
    const literal = toPgVectorLiteral(opts.vector);
    const params: unknown[] = [literal];
    let idx = 2;
    const sideFilter = opts.side
      ? opts.side === 'LOST'
        ? 'AND i.lost_report_id IS NOT NULL'
        : 'AND i.found_report_id IS NOT NULL'
      : 'AND (i.lost_report_id IS NOT NULL OR i.found_report_id IS NOT NULL)';

    let collegeFilter = '';
    if (opts.collegeId) {
      params.push(opts.collegeId);
      collegeFilter = `AND COALESCE(lr.college_id, fr.college_id) = $${idx}::uuid`;
      idx += 1;
    }

    let categoryFilter = '';
    if (opts.categoryId) {
      params.push(opts.categoryId);
      categoryFilter = `AND it.category_id = $${idx}::uuid`;
      idx += 1;
    }

    params.push(opts.limit);
    const limitParam = `$${idx}`;

    const sql = `
      SELECT i.id AS image_id,
             COALESCE(lr.id, fr.id) AS report_id,
             CASE WHEN lr.id IS NOT NULL THEN 'LOST' ELSE 'FOUND' END AS side,
             (e.embedding <=> $1::vector) AS distance
        FROM image_embeddings e
        JOIN item_images i ON i.id = e.image_id AND i.deleted_at IS NULL
        LEFT JOIN lost_reports lr ON lr.id = i.lost_report_id AND lr.deleted_at IS NULL AND lr.status = 'ACTIVE'
        LEFT JOIN found_reports fr ON fr.id = i.found_report_id AND fr.deleted_at IS NULL AND fr.status = 'ACTIVE'
        LEFT JOIN items it ON it.id = COALESCE(lr.item_id, fr.item_id)
       WHERE (lr.id IS NOT NULL OR fr.id IS NOT NULL)
         ${sideFilter}
         ${collegeFilter}
         ${categoryFilter}
       ORDER BY e.embedding <=> $1::vector
       LIMIT ${limitParam}
    `;

    const rows = await this.prisma.$queryRawUnsafe<
      { image_id: string; report_id: string; side: 'LOST' | 'FOUND'; distance: number }[]
    >(sql, ...params);

    return rows.map((r) => ({
      imageId: r.image_id,
      reportId: r.report_id,
      reportSide: r.side,
      similarity: Math.max(0, Math.min(1, 1 - Number(r.distance))),
    }));
  }

  /** Best-image cosine similarity between two reports (for Phase 8's image factor). */
  async pairwiseImageSimilarity(
    lostReportId: string,
    foundReportId: string,
  ): Promise<number | undefined> {
    const rows = await this.prisma.$queryRaw<{ sim: number }[]>`
      SELECT 1 - MIN(ea.embedding <=> eb.embedding) AS sim
        FROM item_images ia
        JOIN image_embeddings ea ON ea.image_id = ia.id
        JOIN item_images ib ON ib.found_report_id = ${foundReportId}::uuid AND ib.deleted_at IS NULL
        JOIN image_embeddings eb ON eb.image_id = ib.id
       WHERE ia.lost_report_id = ${lostReportId}::uuid
         AND ia.deleted_at IS NULL
         AND ea.model_name = eb.model_name
         AND ea.model_version = eb.model_version
    `;
    const sim = rows[0]?.sim;
    if (sim == null) return undefined;
    return Math.max(0, Math.min(1, Number(sim)));
  }

  private async getLatestForImage(imageId: string): Promise<number[] | null> {
    const rows = await this.prisma.$queryRaw<{ embedding: string }[]>`
      SELECT embedding::text AS embedding
        FROM image_embeddings
       WHERE image_id = ${imageId}::uuid
       ORDER BY created_at DESC
       LIMIT 1
    `;
    if (rows.length === 0) return null;
    return fromPgVectorLiteral(rows[0].embedding);
  }
}
