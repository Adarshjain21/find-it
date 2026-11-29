import { Injectable } from '@nestjs/common';
import { Prisma, ReportStatus, ClaimStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { RequestUser } from '../../common/types/request-user';
import { collegeScopeFor } from '../../common/scope/college-scope';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Resolve the effective collegeId to filter by. Non-super users are locked to theirs. */
  private scopedCollegeId(user: RequestUser, requested?: string): string | undefined {
    const scoped = collegeScopeFor(user);
    return scoped ?? requested;
  }

  async overview(user: RequestUser, requestedCollegeId?: string) {
    const collegeId = this.scopedCollegeId(user, requestedCollegeId);
    const [lost, found, matched, returned, pendingClaims] = await this.prisma.$transaction([
      this.prisma.lostReport.count({ where: { collegeId, deletedAt: null } }),
      this.prisma.foundReport.count({ where: { collegeId, deletedAt: null } }),
      // Match counts: scope by join through lostReport.collegeId (either side works since cross-college matches aren't produced).
      this.prisma.matchCandidate.count({
        where: {
          isDismissed: false,
          ...(collegeId ? { lostReport: { collegeId } } : {}),
        },
      }),
      this.prisma.foundReport.count({
        where: { collegeId, status: ReportStatus.RETURNED, deletedAt: null },
      }),
      this.prisma.claim.count({
        where: {
          status: { in: [ClaimStatus.PENDING, ClaimStatus.UNDER_REVIEW] },
          ...(collegeId ? { foundReport: { collegeId } } : {}),
        },
      }),
    ]);

    const totalReports = lost + found;
    const recoveryRate = totalReports > 0 ? Math.round((returned / totalReports) * 10000) / 100 : 0;

    return { lost, found, matched, returned, pendingClaims, recoveryRate };
  }

  async searchesLast7Days(user: RequestUser, requestedCollegeId?: string) {
    const collegeId = this.scopedCollegeId(user, requestedCollegeId);
    // Parameterised to avoid SQL injection; conditional college filter.
    const rows = collegeId
      ? await this.prisma.$queryRaw<{ day: Date; count: bigint }[]>(Prisma.sql`
          SELECT date_trunc('day', created_at) AS day, COUNT(*)::bigint AS count
            FROM search_logs
           WHERE created_at > NOW() - INTERVAL '7 days'
             AND college_id = ${collegeId}::uuid
           GROUP BY day
           ORDER BY day
        `)
      : await this.prisma.$queryRaw<{ day: Date; count: bigint }[]>(Prisma.sql`
          SELECT date_trunc('day', created_at) AS day, COUNT(*)::bigint AS count
            FROM search_logs
           WHERE created_at > NOW() - INTERVAL '7 days'
           GROUP BY day
           ORDER BY day
        `);
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }

  async topCategories(user: RequestUser, limit = 10) {
    const collegeId = this.scopedCollegeId(user);
    // Join through reports so we can narrow by college when needed.
    const rows = collegeId
      ? await this.prisma.$queryRaw<{ name: string; slug: string; count: bigint }[]>(Prisma.sql`
          SELECT c.name, c.slug, COUNT(*)::bigint AS count
            FROM items i
            JOIN item_categories c ON c.id = i.category_id
           WHERE i.deleted_at IS NULL
             AND (EXISTS (SELECT 1 FROM lost_reports lr  WHERE lr.item_id = i.id AND lr.college_id = ${collegeId}::uuid)
               OR EXISTS (SELECT 1 FROM found_reports fr WHERE fr.item_id = i.id AND fr.college_id = ${collegeId}::uuid))
           GROUP BY c.id, c.name, c.slug
           ORDER BY count DESC
           LIMIT ${limit}
        `)
      : await this.prisma.$queryRaw<{ name: string; slug: string; count: bigint }[]>(Prisma.sql`
          SELECT c.name, c.slug, COUNT(*)::bigint AS count
            FROM items i
            JOIN item_categories c ON c.id = i.category_id
           WHERE i.deleted_at IS NULL
           GROUP BY c.id, c.name, c.slug
           ORDER BY count DESC
           LIMIT ${limit}
        `);
    return rows.map((r) => ({ name: r.name, slug: r.slug, count: Number(r.count) }));
  }

  async matchQuality(user: RequestUser) {
    const collegeId = this.scopedCollegeId(user);
    const rows = await this.prisma.matchFeedback.groupBy({
      by: ['verdict'],
      _count: true,
      where: collegeId
        ? { match: { lostReport: { collegeId } } }
        : undefined,
    });
    const map = { RELEVANT: 0, INCORRECT: 0, UNSURE: 0 };
    for (const r of rows) map[r.verdict] = r._count;
    const totalVoted = map.RELEVANT + map.INCORRECT + map.UNSURE;
    const precisionProxy = totalVoted === 0 ? null : map.RELEVANT / (map.RELEVANT + map.INCORRECT || 1);
    return { feedback: map, precisionProxy };
  }
}
