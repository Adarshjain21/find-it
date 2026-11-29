'use client';
import * as React from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageThumb } from '@/components/shared/image-thumb';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { reportsApi } from '@/features/api/reports';
import { aiApi } from '@/features/api/ai';
import { useAuthStore } from '@/lib/auth-store';
import { formatDateTime, formatScore, scoreTier, timeAgo } from '@/lib/format';
import { toast } from '@/components/ui/toaster';
import type { FoundReport, LostReport, MatchRecord, Report, ReportKind } from '@/types/api';
import { Sparkles, RefreshCcw, Tag } from 'lucide-react';

export function ReportDetail({ kind, id }: { kind: 'lost' | 'found'; id: string }) {
  const user = useAuthStore((s) => s.user);
  const qc = useQueryClient();

  const reportQ = useQuery<Report>({
    queryKey: [`${kind}-report`, id],
    queryFn: () =>
      (kind === 'lost' ? reportsApi.getLost(id) : reportsApi.getFound(id)) as Promise<Report>,
  });

  const matches = useQuery({
    queryKey: ['matches', kind, id],
    queryFn: () => aiApi.matches(id, (kind.toUpperCase() as ReportKind)),
  });

  const recalc = useMutation({
    mutationFn: () => aiApi.recalculate({ reportType: kind.toUpperCase() as ReportKind, reportId: id }),
    onSuccess: () => {
      toast({ title: 'Recompute queued', description: 'Match candidates will refresh shortly.' });
      setTimeout(() => qc.invalidateQueries({ queryKey: ['matches', kind, id] }), 3_000);
    },
  });

  if (reportQ.isPending) {
    return (
      <div className="container space-y-6 py-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (reportQ.error) {
    return (
      <div className="container py-8">
        <ErrorState title="Could not load report" description={(reportQ.error as Error).message} onRetry={() => void reportQ.refetch()} />
      </div>
    );
  }
  const report = reportQ.data!;
  const isOwner = report.userId === user?.id;
  const isClosed = ['RETURNED', 'CLOSED'].includes(report.status);
  const timestampISO = kind === 'lost' ? (report as LostReport).lostAt : (report as FoundReport).foundAt;
  const location = kind === 'lost' ? (report as LostReport).lastSeenLocation : (report as FoundReport).foundLocation;

  return (
    <div className="container space-y-6 py-8">
      <Link href={isOwner ? '/reports/mine' : '/search'} className="inline-block text-sm font-medium text-accent hover:underline">
        {isOwner ? 'My reports' : 'Search items'}
      </Link>
      <header className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border bg-card p-5 sm:p-7">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant={kind === 'lost' ? 'destructive' : 'success'}>{kind.toUpperCase()}</Badge>
            <ReportStatusBadge status={report.status} />
          </div>
          <h1 className="mt-3 break-words text-3xl font-semibold sm:text-4xl">{report.item.title}</h1>
          <p className="text-sm text-muted-foreground">
            {report.college.name} · {location ? `${location.name} · ` : ''}
            {formatDateTime(timestampISO)} ({timeAgo(timestampISO)})
          </p>
        </div>
        <div className="flex gap-2">
          {isOwner && !isClosed ? (
            <Button variant="outline" onClick={() => recalc.mutate()} disabled={recalc.isPending}>
              <RefreshCcw className="h-4 w-4" />
              Check for new matches
            </Button>
          ) : !isOwner && kind === 'found' && !isClosed ? (
            <Button asChild>
              <Link href={`/claims/new?foundReportId=${id}`}>Start an ownership claim</Link>
            </Button>
          ) : null}
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1fr_auto]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle className="text-base">Description</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="whitespace-pre-wrap">{report.description}</p>
            <div className="flex flex-wrap gap-2 text-xs">
              {report.item.brand && (
                <Badge variant="secondary">
                  <Tag className="mr-1 h-3 w-3" /> brand: {report.item.brand}
                </Badge>
              )}
              {report.item.model && <Badge variant="secondary">model: {report.item.model}</Badge>}
              {report.item.color && <Badge variant="secondary">color: {report.item.color}</Badge>}
              {report.item.category?.name && <Badge variant="secondary">category: {report.item.category.name}</Badge>}
            </div>
          </CardContent>
        </Card>

        <Card className="w-full lg:w-80">
          <CardHeader>
            <CardTitle className="text-base">Images</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-2">
              {[...(report.images ?? []), ...(report.item.images ?? [])].map((img) => (
                <ImageThumb key={img.id} imageId={img.id} className="h-28 w-full" />
              ))}
              {report.images.length + (report.item.images?.length ?? 0) === 0 ? (
                <p className="col-span-2 text-xs text-muted-foreground">No images attached.</p>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Potential matches</h2>
          <p className="text-xs text-muted-foreground">
            Scores suggest a connection; they are not proof of ownership.
          </p>
        </div>
        {matches.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-20" />
            <Skeleton className="h-20" />
          </div>
        ) : matches.isError ? (
          <ErrorState title="Could not load matches" onRetry={() => void matches.refetch()} />
        ) : (matches.data?.length ?? 0) === 0 ? (
          <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">{isClosed ? 'This report is closed.' : 'No potential matches yet.'}</p>
        ) : (
          <div className="space-y-2">
            {matches.data!.map((m) => (
              <MatchLink key={m.id} m={m} viewerKind={kind} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MatchLink({ m, viewerKind }: { m: MatchRecord; viewerKind: 'lost' | 'found' }) {
  // Deep link to the compare page; the other-side id is what the viewer wants to see.
  const otherId = viewerKind === 'lost' ? m.foundReportId : m.lostReportId;
  const otherKind = viewerKind === 'lost' ? 'found' : 'lost';
  const tier = scoreTier(m.score);
  const variant = tier === 'strong' ? 'success' : tier === 'possible' ? 'default' : tier === 'weak' ? 'warning' : 'muted';
  return (
    <Link
      href={`/matches/${otherKind}/${otherId}?from=${viewerKind}&fromId=${viewerKind === 'lost' ? m.lostReportId : m.foundReportId}`}
      className="flex items-start justify-between gap-3 rounded-md border p-3 hover:bg-accent/5"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent" />
          <span className="font-medium">Candidate on the {otherKind} side</span>
        </div>
        <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{m.explanation}</p>
      </div>
      <Badge variant={variant}>{formatScore(m.score)}</Badge>
    </Link>
  );
}
