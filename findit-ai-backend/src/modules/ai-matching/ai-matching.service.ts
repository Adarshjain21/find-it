import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, ReportStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequestUser } from '../../common/types/request-user';
import { assertSameCollegeOrNotFound } from '../../common/scope/college-scope';
import { AppConfigService } from '../../config/app-config.service';
import { ItemEmbeddingsService } from '../ai-processing/item-embeddings.service';
import { ImageEmbeddingsService } from '../ai-processing/image-embeddings.service';
import { AIProcessingService } from '../ai-processing/ai-processing.service';
import { NotificationsService } from '../notifications/notifications.service';
import { cosine } from '../../common/utils/pgvector';
import {
  attributeOverlap,
  categorySimilarity,
  composite,
  locationProximityFromMeters,
  timeProximity,
  type ComputedScore,
  type FactorScores,
} from './scoring';
import { explain } from './explain';

export interface MatchRecord {
  id: string;
  lostReportId: string;
  foundReportId: string;
  score: number;
  factorScores: FactorScores;
  explanation: string;
  algorithmVersion: string;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class AIMatchingService {
  private readonly logger = new Logger(AIMatchingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly cfg: AppConfigService,
    private readonly embeddings: ItemEmbeddingsService,
    private readonly imageEmbeddings: ImageEmbeddingsService,
    private readonly aiProcessing: AIProcessingService,
    private readonly notifications: NotificationsService,
  ) {}

  async recomputeForReport(reportType: 'LOST' | 'FOUND', reportId: string): Promise<number> {
    const candidateSide = reportType === 'LOST' ? 'FOUND' : 'LOST';
    const focus = await this.loadReport(reportType, reportId);
    if (!focus) return 0;

    const focusEmbedding = await this.embeddings.getLatestFor(
      reportType === 'LOST' ? 'LOST_REPORT' : 'FOUND_REPORT',
      reportId,
    );

    let hits: { sourceId: string; similarity: number }[] = [];
    if (focusEmbedding) {
      hits = await this.embeddings.searchByVector({
        queryVector: focusEmbedding.vector,
        sourceType: candidateSide === 'LOST' ? 'LOST_REPORT' : 'FOUND_REPORT',
        limit: 50,
        collegeId: focus.collegeId,
      });
    } else {
      // Fallback: fetch active candidates from the same college by time window if no embedding is ready yet.
      const sinceDays = 90;
      const rows =
        candidateSide === 'LOST'
          ? await this.prisma.lostReport.findMany({
              where: {
                collegeId: focus.collegeId,
                status: ReportStatus.ACTIVE,
                deletedAt: null,
                lostAt: { gte: new Date(Date.now() - sinceDays * 86_400_000) },
              },
              select: { id: true },
            })
          : await this.prisma.foundReport.findMany({
              where: {
                collegeId: focus.collegeId,
                status: ReportStatus.ACTIVE,
                deletedAt: null,
                foundAt: { gte: new Date(Date.now() - sinceDays * 86_400_000) },
              },
              select: { id: true },
            });
      hits = rows.map((r) => ({ sourceId: r.id, similarity: 0 }));
    }

    if (hits.length === 0) return 0;

    const candidateIds = hits.map((h) => h.sourceId);
    const candidates = await this.loadReports(candidateSide, candidateIds);
    const simMap = new Map(hits.map((h) => [h.sourceId, h.similarity]));
    const weights = this.cfg.matching.weights;
    const algoVersion = this.cfg.matching.algorithmVersion;

    const lostId = (reportType === 'LOST' ? focus.id : null) ?? null;
    const foundId = (reportType === 'FOUND' ? focus.id : null) ?? null;
    let written = 0;

    for (const c of candidates) {
      const lost = reportType === 'LOST' ? focus : c;
      const found = reportType === 'FOUND' ? focus : c;
      if (lost.id === found.id) continue;

      const semantic = simMap.get(c.id) ?? (
        focusEmbedding && c.embedding ? Math.max(0, cosine(focusEmbedding.vector, c.embedding)) : undefined
      );

      const image = await this.imageEmbeddings
        .pairwiseImageSimilarity(lost.id, found.id)
        .catch(() => undefined);

      const factors: FactorScores = {
        semantic,
        image,
        category: categorySimilarity(
          { id: lost.item.categoryId ?? null, parentId: lost.item.category?.parentId ?? null },
          { id: found.item.categoryId ?? null, parentId: found.item.category?.parentId ?? null },
        ),
        location: await this.locationFactor(lost, found),
        time: timeProximity(lost.at, found.at),
        attributes: attributeOverlap(lost.item, found.item),
      };

      const scored = composite(factors, {
        semantic: weights.semantic,
        image: weights.image,
        category: weights.category,
        location: weights.location,
        time: weights.time,
        attributes: weights.attributes,
      });

      if (scored.score < this.cfg.matching.thresholdWeak) continue;

      const sharedAttrs = this.sharedAttrLabels(lost.item, found.item);
      const { distanceMeters } = await this.distanceMeters(lost, found);
      const daysApart = Math.abs(lost.at.getTime() - found.at.getTime()) / 86_400_000;
      const explanation = explain(scored, {
        lostTitle: lost.item.title,
        foundTitle: found.item.title,
        distanceMeters,
        daysApart,
        sharedAttributes: sharedAttrs,
        category: {
          lost: lost.item.category?.name ?? null,
          found: found.item.category?.name ?? null,
          sameId: lost.item.categoryId != null && lost.item.categoryId === found.item.categoryId,
        },
      });

      await this.upsertMatch(lost.id, found.id, scored, explanation, algoVersion);
      written += 1;

      if (scored.score >= this.cfg.matching.thresholdStrong) {
        await this.notifyBothSides(lost.id, found.id, scored.score, explanation).catch((err) =>
          this.logger.warn({ err }, 'Match notification delivery failed'),
        );
      } else if (scored.score >= this.cfg.matching.thresholdPossible) {
        await this.notifyOwnerSide(reportType, focus.id, scored.score, explanation).catch(() => undefined);
      }
    }

    this.logger.log({ reportType, reportId, written }, 'Match candidates upserted');
    return written;

    // Unused but kept for type narrowing clarity.
    void lostId;
    void foundId;
  }

  async listForReport(
    user: RequestUser,
    reportType: 'LOST' | 'FOUND',
    reportId: string,
  ): Promise<MatchRecord[]> {
    // Verify the report belongs to the caller's college before returning matches.
    const report =
      reportType === 'LOST'
        ? await this.prisma.lostReport.findUnique({ where: { id: reportId }, select: { collegeId: true } })
        : await this.prisma.foundReport.findUnique({ where: { id: reportId }, select: { collegeId: true } });
    if (!report) throw new NotFoundException('Report not found.');
    assertSameCollegeOrNotFound(user, report.collegeId, 'Report not found.');

    const where =
      reportType === 'LOST'
        ? { lostReportId: reportId, isDismissed: false }
        : { foundReportId: reportId, isDismissed: false };
    const rows = await this.prisma.matchCandidate.findMany({
      where,
      orderBy: { score: 'desc' },
    });
    return rows.map((r) => ({
      id: r.id,
      lostReportId: r.lostReportId,
      foundReportId: r.foundReportId,
      score: r.score,
      factorScores: r.factorScores as FactorScores,
      explanation: r.explanation,
      algorithmVersion: r.algorithmVersion,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  }

  async recordFeedback(
    matchId: string,
    userId: string,
    verdict: 'RELEVANT' | 'INCORRECT' | 'UNSURE',
    comment?: string,
  ): Promise<void> {
    await this.prisma.matchFeedback.upsert({
      where: { matchId_userId: { matchId, userId } },
      update: { verdict, comment },
      create: { matchId, userId, verdict, comment },
    });
    if (verdict === 'INCORRECT') {
      await this.prisma.matchCandidate.update({
        where: { id: matchId },
        data: { isDismissed: true, dismissedReason: `user-feedback:${userId}` },
      });
    }
  }

  // ---------- helpers ----------

  private async loadReport(
    reportType: 'LOST' | 'FOUND',
    id: string,
  ): Promise<LoadedReport | null> {
    if (reportType === 'LOST') {
      const r = await this.prisma.lostReport.findUnique({
        where: { id },
        include: { item: { include: { category: true } } },
      });
      if (!r || r.deletedAt) return null;
      return {
        id: r.id,
        side: 'LOST',
        collegeId: r.collegeId,
        at: r.lostAt,
        lat: r.lastSeenLat ? Number(r.lastSeenLat) : null,
        lng: r.lastSeenLng ? Number(r.lastSeenLng) : null,
        item: this.pickItem(r.item),
      };
    }
    const r = await this.prisma.foundReport.findUnique({
      where: { id },
      include: { item: { include: { category: true } } },
    });
    if (!r || r.deletedAt) return null;
    return {
      id: r.id,
      side: 'FOUND',
      collegeId: r.collegeId,
      at: r.foundAt,
      lat: r.foundLat ? Number(r.foundLat) : null,
      lng: r.foundLng ? Number(r.foundLng) : null,
      item: this.pickItem(r.item),
    };
  }

  private async loadReports(
    side: 'LOST' | 'FOUND',
    ids: string[],
  ): Promise<(LoadedReport & { embedding: number[] | null })[]> {
    if (ids.length === 0) return [];
    const rows =
      side === 'LOST'
        ? await this.prisma.lostReport.findMany({
            where: { id: { in: ids }, deletedAt: null, status: ReportStatus.ACTIVE },
            include: { item: { include: { category: true } } },
          })
        : await this.prisma.foundReport.findMany({
            where: { id: { in: ids }, deletedAt: null, status: ReportStatus.ACTIVE },
            include: { item: { include: { category: true } } },
          });

    const loaded = await Promise.all(
      rows.map(async (r) => {
        const emb = await this.embeddings.getLatestFor(
          side === 'LOST' ? 'LOST_REPORT' : 'FOUND_REPORT',
          r.id,
        );
        const base: LoadedReport =
          side === 'LOST'
            ? {
                id: r.id,
                side: 'LOST',
                collegeId: r.collegeId,
                at: (r as { lostAt: Date }).lostAt,
                lat: (r as { lastSeenLat: Prisma.Decimal | null }).lastSeenLat
                  ? Number((r as { lastSeenLat: Prisma.Decimal }).lastSeenLat)
                  : null,
                lng: (r as { lastSeenLng: Prisma.Decimal | null }).lastSeenLng
                  ? Number((r as { lastSeenLng: Prisma.Decimal }).lastSeenLng)
                  : null,
                item: this.pickItem((r as { item: ItemRow }).item),
              }
            : {
                id: r.id,
                side: 'FOUND',
                collegeId: r.collegeId,
                at: (r as { foundAt: Date }).foundAt,
                lat: (r as { foundLat: Prisma.Decimal | null }).foundLat
                  ? Number((r as { foundLat: Prisma.Decimal }).foundLat)
                  : null,
                lng: (r as { foundLng: Prisma.Decimal | null }).foundLng
                  ? Number((r as { foundLng: Prisma.Decimal }).foundLng)
                  : null,
                item: this.pickItem((r as { item: ItemRow }).item),
              };
        return { ...base, embedding: emb?.vector ?? null };
      }),
    );
    return loaded;
  }

  private pickItem(i: ItemRow): LoadedReport['item'] {
    return {
      title: i.title,
      brand: i.brand ?? null,
      model: i.model ?? null,
      color: i.color ?? null,
      categoryId: i.categoryId ?? null,
      category: i.category ? { id: i.category.id, name: i.category.name, parentId: i.category.parentId ?? null } : null,
    };
  }

  private async locationFactor(a: LoadedReport, b: LoadedReport): Promise<number | undefined> {
    const { distanceMeters } = await this.distanceMeters(a, b);
    return locationProximityFromMeters(distanceMeters);
  }

  private async distanceMeters(a: LoadedReport, b: LoadedReport): Promise<{ distanceMeters: number | null }> {
    if (a.lat == null || a.lng == null || b.lat == null || b.lng == null) {
      return { distanceMeters: null };
    }
    const rows = await this.prisma.$queryRaw<{ meters: number }[]>`
      SELECT ST_Distance(
        ST_SetSRID(ST_MakePoint(${a.lng}, ${a.lat}), 4326)::geography,
        ST_SetSRID(ST_MakePoint(${b.lng}, ${b.lat}), 4326)::geography
      ) AS meters
    `;
    const meters = rows[0]?.meters != null ? Number(rows[0].meters) : null;
    return { distanceMeters: meters };
  }

  private sharedAttrLabels(a: LoadedReport['item'], b: LoadedReport['item']): string[] {
    const labels: string[] = [];
    const eq = (x: string | null, y: string | null) => !!x && !!y && x.toLowerCase() === y.toLowerCase();
    if (eq(a.brand, b.brand) && a.brand) labels.push(`brand "${a.brand}"`);
    if (eq(a.model, b.model) && a.model) labels.push(`model "${a.model}"`);
    if (eq(a.color, b.color) && a.color) labels.push(`color "${a.color}"`);
    return labels;
  }

  private async notifyBothSides(
    lostId: string,
    foundId: string,
    score: number,
    explanation: string,
  ): Promise<void> {
    const [lost, found] = await Promise.all([
      this.prisma.lostReport.findUnique({ where: { id: lostId }, select: { userId: true } }),
      this.prisma.foundReport.findUnique({ where: { id: foundId }, select: { userId: true } }),
    ]);
    const title = 'Strong potential match';
    const body = `A match was suggested with score ${score.toFixed(1)}. Review it in your dashboard.`;
    const payload = { lostReportId: lostId, foundReportId: foundId, score, explanation };
    if (lost)
      await this.notifications.notify({
        userId: lost.userId, type: 'STRONG_MATCH', title, body, payload,
      });
    if (found)
      await this.notifications.notify({
        userId: found.userId, type: 'STRONG_MATCH', title, body, payload,
      });
  }

  private async notifyOwnerSide(
    reportType: 'LOST' | 'FOUND',
    reportId: string,
    score: number,
    explanation: string,
  ): Promise<void> {
    const owner =
      reportType === 'LOST'
        ? await this.prisma.lostReport.findUnique({ where: { id: reportId }, select: { userId: true } })
        : await this.prisma.foundReport.findUnique({ where: { id: reportId }, select: { userId: true } });
    if (!owner) return;
    await this.notifications.notify({
      userId: owner.userId,
      type: 'MATCH_FOUND',
      title: 'New potential match',
      body: `A new candidate was found (score ${score.toFixed(1)}). Review it in your dashboard.`,
      payload: { reportId, reportType, score, explanation },
    });
  }

  private async upsertMatch(
    lostId: string,
    foundId: string,
    scored: ComputedScore,
    explanation: string,
    algorithmVersion: string,
  ): Promise<void> {
    await this.prisma.matchCandidate.upsert({
      where: { lostReportId_foundReportId: { lostReportId: lostId, foundReportId: foundId } },
      update: {
        score: scored.score,
        factorScores: scored.factors as Prisma.InputJsonValue,
        explanation,
        algorithmVersion,
        isDismissed: false,
      },
      create: {
        lostReportId: lostId,
        foundReportId: foundId,
        score: scored.score,
        factorScores: scored.factors as Prisma.InputJsonValue,
        explanation,
        algorithmVersion,
      },
    });
  }
}

interface ItemRow {
  title: string;
  brand: string | null;
  model: string | null;
  color: string | null;
  categoryId: string | null;
  category: { id: string; name: string; parentId: string | null } | null;
}

interface LoadedReport {
  id: string;
  side: 'LOST' | 'FOUND';
  collegeId: string;
  at: Date;
  lat: number | null;
  lng: number | null;
  item: {
    title: string;
    brand: string | null;
    model: string | null;
    color: string | null;
    categoryId: string | null;
    category: { id: string; name: string; parentId: string | null } | null;
  };
}
