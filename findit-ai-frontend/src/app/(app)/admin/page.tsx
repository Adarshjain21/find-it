'use client';
import { useQuery } from '@tanstack/react-query';
import { analyticsApi } from '@/features/api/admin';
import { claimsApi } from '@/features/api/claims';
import { StatCard } from '@/components/shared/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Boxes, PackageSearch, Sparkles, HandCoins, ShieldAlert } from 'lucide-react';

export default function AdminOverview() {
  const overview = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => analyticsApi.overview() });
  const pending = useQuery({ queryKey: ['claims', 'pending'], queryFn: claimsApi.pending });

  return (
    <div className="space-y-6">
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.isPending ? (
          <>
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </>
        ) : overview.data ? (
          <>
            <StatCard label="Lost" value={overview.data.lost} icon={PackageSearch} />
            <StatCard label="Found" value={overview.data.found} icon={Boxes} tone="success" />
            <StatCard label="Matches" value={overview.data.matched} icon={Sparkles} />
            <StatCard
              label="Recovery rate"
              value={`${overview.data.recoveryRate}%`}
              icon={HandCoins}
              tone="success"
              hint={`${overview.data.returned} returned · ${overview.data.pendingClaims} pending`}
            />
          </>
        ) : null}
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlert className="h-4 w-4 text-warning" />
            Claims awaiting review
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pending.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : (pending.data?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing in the queue.</p>
          ) : (
            <ul className="space-y-2">
              {pending.data!.map((c) => (
                <li key={c.id}>
                  <Link href={`/admin/claims/${c.id}`} className="block rounded-md border p-3 hover:bg-accent/5">
                    <p className="font-medium">{c.foundReport?.description ?? 'Claim'}</p>
                    <p className="line-clamp-2 text-sm text-muted-foreground">{c.rationale}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
