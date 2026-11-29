import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ItemEmbeddingsService } from '../ai-processing/item-embeddings.service';
import { ImageEmbeddingsService } from '../ai-processing/image-embeddings.service';
import { AIServiceClient } from '../ai-processing/ai-service.client';
import { AiSearchDto } from './dto/search.dto';
import { AppConfigService } from '../../config/app-config.service';
import type { Prisma } from '@prisma/client';
import type { RequestUser } from '../../common/types/request-user';
import { collegeScopeFor } from '../../common/scope/college-scope';

export type Side = 'LOST' | 'FOUND';

export interface SearchResult {
  reportId: string;
  side: Side;
  title: string;
  description: string;
  college: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string } | null;
  location: { id: string; name: string; slug: string } | null;
  at: Date;
  imageIds: string[];
  score: number;
  retrieval: 'semantic' | 'keyword' | 'hybrid';
  rerankScore?: number;
  reasons: string[];
}

export interface SearchResponse {
  mode: 'semantic' | 'keyword' | 'hybrid';
  query: string;
  side: Side;
  total: number;
  latencyMs: number;
  degraded: boolean;
  degradedReason?: string;
  extracted?: unknown;
  results: SearchResult[];
}

const SEMANTIC_LIMIT = 60;
const KEYWORD_LIMIT = 60;

@Injectable()
export class AISearchService {
  private readonly logger = new Logger(AISearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embeddings: ItemEmbeddingsService,
    private readonly imageEmbeddings: ImageEmbeddingsService,
    private readonly ai: AIServiceClient,
    private readonly cfg: AppConfigService,
  ) {}

  /** Resolve the effective collegeId filter for this caller. */
  private scopedCollegeId(user: RequestUser, requested?: string): string | undefined {
    const scoped = collegeScopeFor(user);
    // Non-super users: always locked to their own college.
    // SUPER_ADMIN: honour whatever was requested (undefined = search all colleges).
    return scoped ?? requested;
  }

  async searchByImageText(
    user: RequestUser,
    opts: {
      text: string;
      side?: 'LOST' | 'FOUND';
      collegeId?: string;
      categoryId?: string;
      limit: number;
    },
  ): Promise<SearchResult[]> {
    const collegeId = this.scopedCollegeId(user, opts.collegeId);
    const hits = await this.imageEmbeddings.searchImagesByText({
      text: opts.text,
      limit: opts.limit,
      collegeId,
      categoryId: opts.categoryId,
      side: opts.side,
    });
    return this.hydrateByReportSide(hits, opts.limit);
  }

  async searchByImageBytes(
    user: RequestUser,
    opts: {
      bytes: Buffer;
      filename?: string;
      mimeType?: string;
      side?: 'LOST' | 'FOUND';
      collegeId?: string;
      categoryId?: string;
      limit: number;
    },
  ): Promise<SearchResult[]> {
    const collegeId = this.scopedCollegeId(user, opts.collegeId);
    const emb = await this.ai.embedImagesByBytes([
      { buffer: opts.bytes, filename: opts.filename, mimeType: opts.mimeType },
    ]);
    const vec = emb.embeddings[0];
    const hits = await this.imageEmbeddings.searchImagesByVector({
      vector: vec,
      limit: opts.limit,
      collegeId,
      categoryId: opts.categoryId,
      side: opts.side,
    });
    return this.hydrateByReportSide(hits, opts.limit);
  }

  private async hydrateByReportSide(
    hits: { reportId: string; reportSide: 'LOST' | 'FOUND'; similarity: number }[],
    limit: number,
  ): Promise<SearchResult[]> {
    if (hits.length === 0) return [];
    // Collapse multiple image-hits per report → best similarity.
    const best = new Map<string, { side: 'LOST' | 'FOUND'; sim: number }>();
    for (const h of hits) {
      const prev = best.get(h.reportId);
      if (!prev || h.similarity > prev.sim) {
        best.set(h.reportId, { side: h.reportSide, sim: h.similarity });
      }
    }
    const lostIds = [...best.entries()].filter(([, v]) => v.side === 'LOST').map(([k]) => k);
    const foundIds = [...best.entries()].filter(([, v]) => v.side === 'FOUND').map(([k]) => k);

    const [lostRows, foundRows] = await Promise.all([
      lostIds.length
        ? this.prisma.lostReport.findMany({ where: { id: { in: lostIds }, deletedAt: null }, include: this.inc('LOST') })
        : Promise.resolve([]),
      foundIds.length
        ? this.prisma.foundReport.findMany({ where: { id: { in: foundIds }, deletedAt: null }, include: this.inc('FOUND') })
        : Promise.resolve([]),
    ]);

    const results: SearchResult[] = [
      ...lostRows.map((r) => this.mapRow(r as unknown as RawRow, 'LOST', 'semantic', best.get(r.id)?.sim ?? 0)),
      ...foundRows.map((r) => this.mapRow(r as unknown as RawRow, 'FOUND', 'semantic', best.get(r.id)?.sim ?? 0)),
    ];
    results.sort((a, b) => b.score - a.score);
    return results.slice(0, limit);
  }

  async search(user: RequestUser, rawDto: AiSearchDto): Promise<SearchResponse> {
    const started = Date.now();
    // Force collegeId to the caller's scope — non-super users cannot search other colleges.
    const dto: AiSearchDto = { ...rawDto, collegeId: this.scopedCollegeId(user, rawDto.collegeId) };
    const side: Side = dto.side ?? 'FOUND';
    const mode = dto.mode ?? 'hybrid';
    const limit = dto.limit ?? 20;

    let degraded = false;
    let degradedReason: string | undefined;
    let extracted: unknown;

    // Try LLM extraction up front; hybrid uses this to narrow filters.
    if (mode !== 'keyword') {
      try {
        const ex = await this.ai.extract({
          text: dto.query,
          timezone: this.cfg.locale.defaultTimezone,
        });
        extracted = ex.extracted;
        if (ex.degraded) {
          degraded = true;
          degradedReason = `extract: ${ex.degraded_reason ?? 'degraded'}`;
        }
      } catch (err) {
        degraded = true;
        degradedReason = `extract: ${(err as Error).message}`;
      }
    }

    let results: SearchResult[] = [];
    try {
      if (mode === 'keyword') {
        results = await this.keywordRetrieve(dto.query, side, dto, KEYWORD_LIMIT);
      } else if (mode === 'semantic') {
        results = await this.semanticRetrieve(dto.query, side, dto, SEMANTIC_LIMIT);
      } else {
        // hybrid
        const [sem, kw] = await Promise.all([
          this.semanticRetrieve(dto.query, side, dto, SEMANTIC_LIMIT).catch((err) => {
            degraded = true;
            degradedReason = `semantic: ${(err as Error).message}`;
            return [] as SearchResult[];
          }),
          this.keywordRetrieve(dto.query, side, dto, KEYWORD_LIMIT),
        ]);
        results = this.fuseRRF(sem, kw, { k: 60 });
        results = await this.applyRerank(dto.query, results, limit).catch((err) => {
          degraded = true;
          degradedReason = `rerank: ${(err as Error).message}`;
          return results.slice(0, limit);
        });
      }
    } catch (err) {
      this.logger.warn({ err }, 'Search failed; falling back to keyword');
      degraded = true;
      degradedReason = (err as Error).message;
      results = await this.keywordRetrieve(dto.query, side, dto, limit);
    }

    const latencyMs = Date.now() - started;

    this.prisma.searchLog
      .create({
        data: {
          query: dto.query,
          collegeId: dto.collegeId,
          extractedFilters: (extracted ?? {}) as Prisma.InputJsonValue,
          resultCount: results.length,
          latencyMs,
          modeHybrid: mode === 'hybrid',
        },
      })
      .catch(() => undefined);

    return {
      mode,
      query: dto.query,
      side,
      total: results.length,
      latencyMs,
      degraded,
      degradedReason,
      extracted,
      results: results.slice(0, limit),
    };
  }

  // ---------- retrieval ----------

  private async semanticRetrieve(
    query: string,
    side: Side,
    dto: AiSearchDto,
    limit: number,
  ): Promise<SearchResult[]> {
    const { vector } = await this.embeddings.embedText(query, true);
    const hits = await this.embeddings.searchByVector({
      queryVector: vector,
      sourceType: side === 'LOST' ? 'LOST_REPORT' : 'FOUND_REPORT',
      limit,
      collegeId: dto.collegeId,
      categoryId: dto.categoryId,
    });
    return this.hydrate(hits.map((h) => ({ id: h.sourceId, score: h.similarity })), side, 'semantic');
  }

  private async keywordRetrieve(
    query: string,
    side: Side,
    dto: AiSearchDto,
    limit: number,
  ): Promise<SearchResult[]> {
    // pg_trgm similarity ordering; matches on item title + report description.
    const table = side === 'LOST' ? 'lost_reports' : 'found_reports';
    const collegeFilter = dto.collegeId ? `AND r.college_id = $2::uuid` : '';
    const categoryFilter = dto.categoryId ? `AND i.category_id = $${dto.collegeId ? 3 : 2}::uuid` : '';

    const params: unknown[] = [query];
    if (dto.collegeId) params.push(dto.collegeId);
    if (dto.categoryId) params.push(dto.categoryId);
    params.push(limit);
    const limitParam = `$${params.length}`;

    const sql = `
      SELECT r.id AS id,
             GREATEST(
               similarity(i.title, $1::text),
               similarity(r.description, $1::text)
             ) AS score
        FROM ${table} r
        JOIN items i ON i.id = r.item_id
       WHERE r.status = 'ACTIVE'
         AND r.deleted_at IS NULL
         ${collegeFilter}
         ${categoryFilter}
         AND (i.title % $1::text OR r.description % $1::text
              OR i.title ILIKE '%' || $1::text || '%'
              OR r.description ILIKE '%' || $1::text || '%')
       ORDER BY score DESC
       LIMIT ${limitParam}
    `;

    const rows = await this.prisma.$queryRawUnsafe<{ id: string; score: number }[]>(sql, ...params);
    return this.hydrate(rows.map((r) => ({ id: r.id, score: Number(r.score) })), side, 'keyword');
  }

  // ---------- fusion + rerank ----------

  /** Reciprocal-rank fusion. Preserves either side's ordering while merging. */
  private fuseRRF(
    a: SearchResult[],
    b: SearchResult[],
    opts: { k: number },
  ): SearchResult[] {
    const scores = new Map<string, { score: number; row: SearchResult; reasons: Set<string> }>();
    const consume = (list: SearchResult[], from: string) => {
      list.forEach((r, i) => {
        const contrib = 1 / (opts.k + i + 1);
        const prev = scores.get(r.reportId);
        if (prev) {
          prev.score += contrib;
          prev.reasons.add(from);
        } else {
          scores.set(r.reportId, { score: contrib, row: { ...r, retrieval: 'hybrid' }, reasons: new Set([from]) });
        }
      });
    };
    consume(a, 'semantic');
    consume(b, 'keyword');
    return Array.from(scores.values())
      .sort((x, y) => y.score - x.score)
      .map((e) => ({ ...e.row, score: e.score, reasons: Array.from(e.reasons) }));
  }

  private async applyRerank(
    query: string,
    candidates: SearchResult[],
    limit: number,
  ): Promise<SearchResult[]> {
    const pool = candidates.slice(0, 40);
    if (pool.length === 0) return [];
    const res = await this.ai.rerank({
      query,
      candidates: pool.map((r) => ({ id: r.reportId, text: `${r.title}. ${r.description}` })),
      top_k: Math.min(limit, pool.length),
    });
    const scoreMap = new Map(res.results.map((r) => [r.id, r.score]));
    return pool
      .map((r) => ({ ...r, rerankScore: scoreMap.get(r.reportId) ?? 0 }))
      .sort((a, b) => (b.rerankScore ?? 0) - (a.rerankScore ?? 0));
  }

  // ---------- hydration ----------

  private async hydrate(
    hits: { id: string; score: number }[],
    side: Side,
    retrieval: 'semantic' | 'keyword' | 'hybrid',
  ): Promise<SearchResult[]> {
    if (hits.length === 0) return [];
    const ids = hits.map((h) => h.id);
    const byId = new Map(hits.map((h) => [h.id, h.score]));
    const rows =
      side === 'LOST'
        ? await this.prisma.lostReport.findMany({ where: { id: { in: ids }, deletedAt: null }, include: this.inc('LOST') })
        : await this.prisma.foundReport.findMany({ where: { id: { in: ids }, deletedAt: null }, include: this.inc('FOUND') });

    return rows
      .map((r) => this.mapRow(r as unknown as RawRow, side, retrieval, byId.get(r.id) ?? 0))
      .sort((a, b) => b.score - a.score);
  }

  private inc(side: Side) {
    // LostReport and FoundReport each only have one location relation
    // (lastSeenLocation vs foundLocation respectively). Prisma rejects an
    // include that names the other side's field.
    const base = {
      item: { include: { category: true, images: { where: { deletedAt: null }, select: { id: true } } } },
      college: { select: { id: true, name: true, slug: true } },
      images: { where: { deletedAt: null }, select: { id: true } },
    };
    return side === 'LOST'
      ? { ...base, lastSeenLocation: { select: { id: true, name: true, slug: true } } }
      : { ...base, foundLocation: { select: { id: true, name: true, slug: true } } };
  }

  private mapRow(
    row: RawRow,
    side: Side,
    retrieval: 'semantic' | 'keyword' | 'hybrid',
    score: number,
  ): SearchResult {
    const imageIds = [
      ...(row.images ?? []).map((i) => i.id),
      ...(row.item.images ?? []).map((i) => i.id),
    ];
    return {
      reportId: row.id,
      side,
      title: row.item.title,
      description: row.description,
      college: row.college,
      category: row.item.category,
      location: side === 'LOST' ? row.lastSeenLocation ?? null : row.foundLocation ?? null,
      at: (side === 'LOST' ? row.lostAt : row.foundAt) as Date,
      imageIds,
      score,
      retrieval,
      reasons: [],
    };
  }
}

interface RawRow {
  id: string;
  description: string;
  college: { id: string; name: string; slug: string };
  item: {
    title: string;
    category: { id: string; name: string; slug: string } | null;
    images: { id: string }[];
  };
  images: { id: string }[];
  lostAt?: Date;
  foundAt?: Date;
  lastSeenLocation?: { id: string; name: string; slug: string } | null;
  foundLocation?: { id: string; name: string; slug: string } | null;
}
