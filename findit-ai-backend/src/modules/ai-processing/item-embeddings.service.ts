import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AIServiceClient } from './ai-service.client';
import { toPgVectorLiteral, l2Normalize, fromPgVectorLiteral } from '../../common/utils/pgvector';

export type EmbeddingSourceType = 'LOST_REPORT' | 'FOUND_REPORT' | 'ITEM' | 'SEARCH_QUERY';

export interface PersistedEmbedding {
  id: string;
  sourceType: EmbeddingSourceType;
  sourceId: string;
  modelName: string;
  modelVersion: string;
  dimension: number;
  embedding: number[];
}

@Injectable()
export class ItemEmbeddingsService {
  private readonly logger = new Logger(ItemEmbeddingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly ai: AIServiceClient,
  ) {}

  /** Embed a raw text and return the vector + model metadata. Does not persist. */
  async embedText(text: string, normalize = true): Promise<{ vector: number[]; modelName: string; modelVersion: string }> {
    const res = await this.ai.embedText({ texts: [text], normalize });
    const raw = res.embeddings[0];
    const vec = normalize ? l2Normalize(raw) : raw;
    return { vector: vec, modelName: res.model_name, modelVersion: res.model_version };
  }

  /** Embed and persist / update. Idempotent on (source_type, source_id, model_name, model_version). */
  async upsert(
    sourceType: EmbeddingSourceType,
    sourceId: string,
    text: string,
  ): Promise<PersistedEmbedding> {
    const { vector, modelName, modelVersion } = await this.embedText(text, true);
    const dimension = vector.length;
    const literal = toPgVectorLiteral(vector);

    // Prisma can't write Unsupported(vector); use raw SQL.
    // The ON CONFLICT clause matches the compound unique index.
    const rows = await this.prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO item_embeddings (
        id, source_type, source_id, model_name, model_version, dimension, embedding, created_at
      ) VALUES (
        gen_random_uuid(),
        ${sourceType}::"EmbeddingSourceType",
        ${sourceId}::uuid,
        ${modelName},
        ${modelVersion},
        ${dimension},
        ${literal}::vector,
        NOW()
      )
      ON CONFLICT (source_type, source_id, model_name, model_version)
      DO UPDATE SET embedding = EXCLUDED.embedding, dimension = EXCLUDED.dimension
      RETURNING id
    `;
    const row = rows[0];
    this.logger.debug({ sourceType, sourceId, id: row.id, dim: dimension }, 'Embedding upserted');

    return {
      id: row.id,
      sourceType,
      sourceId,
      modelName,
      modelVersion,
      dimension,
      embedding: vector,
    };
  }

  /** Fetch the latest embedding for a report (newest model_version). */
  async getLatestFor(
    sourceType: EmbeddingSourceType,
    sourceId: string,
  ): Promise<{ modelName: string; modelVersion: string; vector: number[] } | null> {
    const rows = await this.prisma.$queryRaw<
      { model_name: string; model_version: string; embedding: string }[]
    >`
      SELECT model_name, model_version, embedding::text AS embedding
        FROM item_embeddings
       WHERE source_type = ${sourceType}::"EmbeddingSourceType"
         AND source_id   = ${sourceId}::uuid
       ORDER BY created_at DESC
       LIMIT 1
    `;
    if (rows.length === 0) return null;
    const vec = fromPgVectorLiteral(rows[0].embedding);
    if (!vec) return null;
    return { modelName: rows[0].model_name, modelVersion: rows[0].model_version, vector: vec };
  }

  /**
   * Search active reports by cosine similarity. Returns top-K ids with distance.
   * `sourceType` filters which side of the catalog to query against.
   */
  async searchByVector(opts: {
    queryVector: number[];
    sourceType: 'LOST_REPORT' | 'FOUND_REPORT';
    limit: number;
    collegeId?: string;
    categoryId?: string;
    activeOnly?: boolean;
  }): Promise<{ sourceId: string; distance: number; similarity: number }[]> {
    const { queryVector, sourceType, limit, collegeId, categoryId, activeOnly = true } = opts;
    const literal = toPgVectorLiteral(queryVector);

    const table = sourceType === 'LOST_REPORT' ? 'lost_reports' : 'found_reports';
    const collegeFilter = collegeId ? `AND r.college_id = $2::uuid` : '';
    const categoryFilter = categoryId ? `AND i.category_id = $${collegeId ? 3 : 2}::uuid` : '';
    const activeFilter = activeOnly ? `AND r.status = 'ACTIVE' AND r.deleted_at IS NULL` : '';

    // Compose params in order for parameterised execution
    const params: unknown[] = [literal];
    if (collegeId) params.push(collegeId);
    if (categoryId) params.push(categoryId);
    params.push(sourceType);
    params.push(limit);

    const sourceTypeParam = `$${params.length - 1}::"EmbeddingSourceType"`;
    const limitParam = `$${params.length}`;

    const sql = `
      SELECT e.source_id, (e.embedding <=> $1::vector) AS distance
        FROM item_embeddings e
        JOIN ${table} r ON r.id = e.source_id
        JOIN items i    ON i.id = r.item_id
       WHERE e.source_type = ${sourceTypeParam}
         ${collegeFilter}
         ${categoryFilter}
         ${activeFilter}
       ORDER BY e.embedding <=> $1::vector
       LIMIT ${limitParam}
    `;

    const rows = await this.prisma.$queryRawUnsafe<{ source_id: string; distance: number }[]>(sql, ...params);
    return rows.map((r) => ({
      sourceId: r.source_id,
      distance: Number(r.distance),
      // cosine distance is 1 - cosine_sim, so similarity = 1 - distance when embeddings are unit-normalised
      similarity: Math.max(0, Math.min(1, 1 - Number(r.distance))),
    }));
  }
}
