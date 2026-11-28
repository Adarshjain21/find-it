import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { ReportStatus, ClaimStatus } from '@prisma/client';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async overview(campusId?: string) {
    const [lost, found, matched, returned, pendingClaims] = await this.prisma.$transaction([
      this.prisma.lostReport.count({ where: { campusId, deletedAt: null } }),
      this.prisma.foundReport.count({ where: { campusId, deletedAt: null } }),
      this.prisma.matchCandidate.count({ where: { isDismissed: false } }),
      this.prisma.foundReport.count({ where: { campusId, status: ReportStatus.RETURNED, deletedAt: null } }),
      this.prisma.claim.count({ where: { status: { in: [ClaimStatus.PENDING, ClaimStatus.UNDER_REVIEW] } } }),
    ]);

    const totalReports = lost + found;
    const recoveryRate = totalReports > 0 ? Math.round((returned / totalReports) * 10000) / 100 : 0;

    return { lost, found, matched, returned, pendingClaims, recoveryRate };
  }

  async searchesLast7Days(campusId?: string) {
    const rows = await this.prisma.$queryRaw<{ day: Date; count: bigint }[]>`
      SELECT date_trunc('day', created_at) AS day, COUNT(*)::bigint AS count
        FROM search_logs
       WHERE created_at > NOW() - INTERVAL '7 days'
         ${campusId ? `AND campus_id = '${campusId}'::uuid` : ''}
       GROUP BY day
       ORDER BY day
    `;
    return rows.map((r) => ({ day: r.day, count: Number(r.count) }));
  }

  async topCategories(limit = 10) {
    const rows = await this.prisma.$queryRaw<{ name: string; slug: string; count: bigint }[]>`
      SELECT c.name, c.slug, COUNT(*)::bigint AS count
        FROM items i
        JOIN item_categories c ON c.id = i.category_id
       WHERE i.deleted_at IS NULL
       GROUP BY c.id, c.name, c.slug
       ORDER BY count DESC
       LIMIT ${limit}
    `;
    return rows.map((r) => ({ name: r.name, slug: r.slug, count: Number(r.count) }));
  }

  async matchQuality() {
    const rows = await this.prisma.matchFeedback.groupBy({
      by: ['verdict'],
      _count: true,
    });
    const map = { RELEVANT: 0, INCORRECT: 0, UNSURE: 0 };
    for (const r of rows) map[r.verdict] = r._count;
    const totalVoted = map.RELEVANT + map.INCORRECT + map.UNSURE;
    const precisionProxy = totalVoted === 0 ? null : map.RELEVANT / (map.RELEVANT + map.INCORRECT || 1);
    return { feedback: map, precisionProxy };
  }
}
