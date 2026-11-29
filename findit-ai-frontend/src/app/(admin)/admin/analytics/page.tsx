'use client';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/shared/stat-card';
import { analyticsApi } from '@/features/api/admin';
import { Boxes, PackageSearch, Sparkles, HandCoins } from 'lucide-react';

export default function AdminAnalytics() {
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => analyticsApi.overview() });
  const searches = useQuery({ queryKey: ['admin', 'searches7d'], queryFn: () => analyticsApi.searches7d() });
  const top = useQuery({ queryKey: ['admin', 'top-cats'], queryFn: () => analyticsApi.topCategories(10) });
  const quality = useQuery({ queryKey: ['admin', 'match-quality'], queryFn: () => analyticsApi.matchQuality() });

  const maxSearch = Math.max(1, ...(searches.data ?? []).map((d) => d.count));

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.data ? (
          <>
            <StatCard label="Lost" value={overview.data.lost} icon={PackageSearch} />
            <StatCard label="Found" value={overview.data.found} icon={Boxes} tone="success" />
            <StatCard label="Matches" value={overview.data.matched} icon={Sparkles} />
            <StatCard label="Recovery rate" value={`${overview.data.recoveryRate}%`} icon={HandCoins} tone="success" />
          </>
        ) : (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Searches in the last 7 days</CardTitle>
          </CardHeader>
          <CardContent>
            {searches.isPending ? (
              <Skeleton className="h-32" />
            ) : (
              <ul className="flex h-40 items-end gap-2" aria-label="Searches by day">
                {(searches.data ?? []).map((d) => (
                  <li key={d.day} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-xs font-medium tabular-nums">{d.count}</span>
                    <div
                      className="w-full rounded-t bg-accent"
                      style={{ height: `${(d.count / maxSearch) * 72}%` }}
                      aria-hidden
                    />
                    <span className="text-xs text-muted-foreground">
                      {new Date(d.day).toLocaleDateString(undefined, { weekday: 'short' })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top categories</CardTitle>
          </CardHeader>
          <CardContent>
            {top.isPending ? (
              <Skeleton className="h-32" />
            ) : (
              <ul className="space-y-1 text-sm">
                {(top.data ?? []).map((c) => (
                  <li key={c.slug} className="flex justify-between">
                    <span>{c.name}</span>
                    <span className="text-muted-foreground">{c.count}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Match quality (user feedback)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {quality.isPending ? (
            <Skeleton className="h-16" />
          ) : (
            <>
              <div className="flex flex-wrap gap-4">
                <span>Relevant: <strong>{quality.data?.feedback.RELEVANT ?? 0}</strong></span>
                <span>Incorrect: <strong>{quality.data?.feedback.INCORRECT ?? 0}</strong></span>
                <span>Unsure: <strong>{quality.data?.feedback.UNSURE ?? 0}</strong></span>
              </div>
              <p className="text-muted-foreground">
                Precision proxy:{' '}
                {quality.data?.precisionProxy != null
                  ? `${Math.round(quality.data.precisionProxy * 100)}%`
                  : '—'}
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
