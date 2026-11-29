'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { claimsApi } from '@/features/api/claims';
import { formatDateTime, timeAgo } from '@/lib/format';
import type { ClaimStatus } from '@/types/api';
import { Megaphone } from 'lucide-react';

const BADGE: Record<ClaimStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'muted' | 'secondary' }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  UNDER_REVIEW: { label: 'Under review', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'destructive' },
  CANCELLED: { label: 'Cancelled', variant: 'muted' },
  COMPLETED: { label: 'Completed', variant: 'success' },
};

export default function MyClaimsPage() {
  const q = useQuery({ queryKey: ['claims', 'mine'], queryFn: claimsApi.mine });
  return (
    <div className="container space-y-6 py-8">
      <header>
        <h1 className="text-3xl font-semibold sm:text-4xl">My claims</h1>
        <p className="mt-2 text-muted-foreground">Track review, add private proof and check pickup details.</p>
      </header>
      {q.isPending ? (
        <div className="space-y-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : q.isError ? (
        <ErrorState title="Could not load your claims" onRetry={() => void q.refetch()} />
      ) : (q.data?.length ?? 0) === 0 ? (
        <EmptyState icon={<Megaphone className="h-6 w-6" />} title="No claims yet" description="Open a found report that looks like yours to start a claim."
          action={<Button asChild><Link href="/search">Search found items</Link></Button>} />
      ) : (
        <div className="space-y-2">
          {q.data!.map((c) => {
            const b = BADGE[c.status];
            return (
              <Link key={c.id} href={`/claims/${c.id}`} className="block rounded-xl border bg-card p-4 hover:border-accent/40 hover:bg-accent-soft/50">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="line-clamp-1 font-medium">{c.foundReport?.description ?? 'Claim'}</p>
                    <p className="line-clamp-1 text-sm text-muted-foreground">{c.rationale}</p>
                    <p className="mt-1 text-xs text-muted-foreground" title={formatDateTime(c.createdAt)}>
                      Submitted {timeAgo(c.createdAt)}
                    </p>
                  </div>
                  <Badge variant={b.variant}>{b.label}</Badge>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
