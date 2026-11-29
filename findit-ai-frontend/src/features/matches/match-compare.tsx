'use client';
import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ImageThumb } from '@/components/shared/image-thumb';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { Progress } from '@/components/ui/progress';
import { reportsApi } from '@/features/api/reports';
import { aiApi } from '@/features/api/ai';
import { toast } from '@/components/ui/toaster';
import { formatDateTime, formatScore, scoreTier, timeAgo } from '@/lib/format';
import type { MatchFactorScores, MatchRecord, Report } from '@/types/api';
import { ThumbsUp, ThumbsDown, HelpCircle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuthStore } from '@/lib/auth-store';

interface Props {
  otherKind: 'lost' | 'found';
  otherId: string;
}

export function MatchCompare({ otherKind, otherId }: Props) {
  const params = useSearchParams();
  const fromKind = (params.get('from') as 'lost' | 'found' | null) ?? (otherKind === 'lost' ? 'found' : 'lost');
  const fromId = params.get('fromId');
  const userId = useAuthStore((state) => state.user?.id);

  const fromQ = useQuery<Report>({
    queryKey: [`${fromKind}-report`, fromId],
    queryFn: () =>
      (fromKind === 'lost' ? reportsApi.getLost(fromId!) : reportsApi.getFound(fromId!)) as Promise<Report>,
    enabled: !!fromId,
  });
  const otherQ = useQuery<Report>({
    queryKey: [`${otherKind}-report`, otherId],
    queryFn: () =>
      (otherKind === 'lost' ? reportsApi.getLost(otherId) : reportsApi.getFound(otherId)) as Promise<Report>,
  });

  // Fetch matches of the "from" side so we can locate the exact match record for score + factors.
  const matchesQ = useQuery({
    queryKey: ['matches', fromKind, fromId],
    queryFn: () => aiApi.matches(fromId!, fromKind.toUpperCase() as 'LOST' | 'FOUND'),
    enabled: !!fromId,
  });

  const lostId = fromKind === 'lost' ? fromId : otherId;
  const foundId = fromKind === 'found' ? fromId : otherId;
  const match = matchesQ.data?.find((m) => m.lostReportId === lostId && m.foundReportId === foundId);

  const feedback = useMutation({
    mutationFn: ({ verdict, matchId }: { verdict: 'RELEVANT' | 'INCORRECT' | 'UNSURE'; matchId: string }) =>
      aiApi.feedback(matchId, verdict),
    onSuccess: (_d, v) => toast({ title: 'Feedback recorded', description: `Marked as ${v.verdict.toLowerCase()}.` }),
  });

  if (!fromId) {
    return (
      <div className="container space-y-4 py-8">
        <ErrorState title="This comparison is missing a report" message="Open a report and select one of its potential matches." />
        <Button asChild variant="outline"><Link href="/reports/mine">My reports</Link></Button>
      </div>
    );
  }
  if (fromQ.isPending || otherQ.isPending) {
    return (
      <div className="container grid gap-4 py-8 md:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    );
  }
  if (fromQ.error || otherQ.error) {
    return (
      <div className="container py-8">
        <ErrorState title="Could not load this pair" description={(fromQ.error ?? otherQ.error)?.message} />
      </div>
    );
  }

  const fromReport = fromQ.data!;
  const otherReport = otherQ.data!;
  const lost = fromKind === 'lost' ? fromReport : otherReport;
  const found = fromKind === 'found' ? fromReport : otherReport;
  const canClaim = !!match && found.userId !== userId && !['RETURNED', 'CLOSED'].includes(found.status);

  return (
    <div className="container space-y-6 py-8">
      <Link href={`/reports/${fromKind}/${encodeURIComponent(fromId)}`} className="text-sm font-medium text-accent hover:underline">Back to report</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">Compare reports</h1>
          <p className="text-sm text-muted-foreground">
            Check the item details, location and date before starting a claim.
          </p>
        </div>
        {match ? <ScorePanel score={match.score} /> : null}
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <SideCard kind="lost" report={lost as never} />
        <SideCard kind="found" report={found as never} />
      </div>

      {match ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Why these reports matched</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm">{match.explanation}</p>
            <FactorBars factors={match.factorScores} />
            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs text-muted-foreground">Was this helpful?</span>
              <Button size="sm" variant="outline" onClick={() => feedback.mutate({ verdict: 'RELEVANT', matchId: match.id })}>
                <ThumbsUp className="h-3.5 w-3.5" /> Relevant
              </Button>
              <Button size="sm" variant="outline" onClick={() => feedback.mutate({ verdict: 'INCORRECT', matchId: match.id })}>
                <ThumbsDown className="h-3.5 w-3.5" /> Incorrect
              </Button>
              <Button size="sm" variant="ghost" onClick={() => feedback.mutate({ verdict: 'UNSURE', matchId: match.id })}>
                <HelpCircle className="h-3.5 w-3.5" /> Unsure
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card className="border-warning/40 bg-warning/5">
        <CardContent className="flex items-start gap-3 pt-6">
          <ShieldAlert className="mt-0.5 h-5 w-5 text-warning" />
          <div className="text-sm">
            <p className="font-medium">Your campus team verifies ownership</p>
            <p className="text-muted-foreground">If the item looks like yours, start a claim and add private proof for review.</p>
          </div>
        </CardContent>
      </Card>

      {canClaim && match ? (
        <div className="flex justify-end">
          <Button asChild size="lg">
            <Link href={`/claims/new?foundReportId=${match.foundReportId}&lostReportId=${match.lostReportId}`}>
              <ShieldCheck className="h-4 w-4" /> Start ownership claim
            </Link>
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ScorePanel({ score }: { score: number }) {
  const tier = scoreTier(score);
  const color =
    tier === 'strong' ? 'text-success' : tier === 'possible' ? 'text-accent' : tier === 'weak' ? 'text-warning' : 'text-muted-foreground';
  return (
    <div className="flex items-center gap-3 rounded-lg border bg-card px-4 py-2">
      <div>
        <div className={`text-3xl font-semibold ${color}`}>{formatScore(score)}</div>
        <div className="text-xs text-muted-foreground">Composite score</div>
      </div>
      <Badge variant={tier === 'strong' ? 'success' : tier === 'possible' ? 'default' : 'warning'}>
        {tier.toUpperCase()}
      </Badge>
    </div>
  );
}

function SideCard({ kind, report }: { kind: 'lost' | 'found'; report: never }) {
  const r = report as unknown as import('@/types/api').LostReport | import('@/types/api').FoundReport;
  const when = kind === 'lost' ? (r as import('@/types/api').LostReport).lostAt : (r as import('@/types/api').FoundReport).foundAt;
  const location =
    kind === 'lost'
      ? (r as import('@/types/api').LostReport).lastSeenLocation
      : (r as import('@/types/api').FoundReport).foundLocation;
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            <Badge variant={kind === 'lost' ? 'destructive' : 'success'}>{kind.toUpperCase()}</Badge>{' '}
            {r.item.title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {[...r.images, ...(r.item.images ?? [])].slice(0, 3).map((img) => (
            <ImageThumb key={img.id} imageId={img.id} className="h-24 w-full" />
          ))}
        </div>
        <p className="text-sm">{r.description}</p>
        <div className="flex flex-wrap gap-2 text-xs">
          {r.item.brand && <Badge variant="secondary">brand: {r.item.brand}</Badge>}
          {r.item.model && <Badge variant="secondary">model: {r.item.model}</Badge>}
          {r.item.color && <Badge variant="secondary">color: {r.item.color}</Badge>}
          {r.item.category?.name && <Badge variant="secondary">cat: {r.item.category.name}</Badge>}
        </div>
        <div className="text-xs text-muted-foreground">
          {r.college.name}
          {location ? ` · ${location.name}` : ''}
          {' · '}
          <span title={formatDateTime(when)}>{timeAgo(when)}</span>
        </div>
      </CardContent>
    </Card>
  );
}

function FactorBars({ factors }: { factors: MatchFactorScores }) {
  const entries: [keyof MatchFactorScores, string][] = [
    ['semantic', 'Description'],
    ['image', 'Image'],
    ['category', 'Category'],
    ['location', 'Location'],
    ['time', 'Time'],
    ['attributes', 'Attributes'],
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {entries.map(([key, label]) => {
        const v = factors[key];
        if (v == null) return (
          <div key={key} className="text-xs text-muted-foreground">
            {label}: not available
          </div>
        );
        const pct = Math.round(v * 100);
        return (
          <div key={key}>
            <div className="mb-1 flex justify-between text-xs">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-medium">{pct}</span>
            </div>
            <Progress value={pct} />
          </div>
        );
      })}
    </div>
  );
}
