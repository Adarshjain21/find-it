'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { claimsApi } from '@/features/api/claims';
import { timeAgo } from '@/lib/format';
import { ShieldCheck } from 'lucide-react';

export default function AdminClaimsPage() {
  const q = useQuery({ queryKey: ['claims', 'open', 'admin'], queryFn: claimsApi.open });
  const review = q.data?.filter((claim) => claim.status !== 'APPROVED') ?? [];
  const pickup = q.data?.filter((claim) => claim.status === 'APPROVED') ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Claim queue</CardTitle>
      </CardHeader>
      <CardContent>
        {q.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : q.isError ? (
          <ErrorState title="Could not load claims" onRetry={() => void q.refetch()} />
        ) : (q.data?.length ?? 0) === 0 ? (
          <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="No open claims" />
        ) : (
          <div className="grid gap-5 lg:grid-cols-2">
          {[{ title: 'Needs review', claims: review }, { title: 'Ready for pickup', claims: pickup }].map(({ title, claims }) => (
            <section key={title} className="rounded-xl border bg-background p-4">
              <h2 className="mb-3 font-semibold">{title} <span className="text-muted-foreground">({claims.length})</span></h2>
              {claims.length === 0 ? <p className="text-sm text-muted-foreground">No claims at this stage.</p> : null}
              <ul className="space-y-2">
            {claims.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/claims/${c.id}`} className="block rounded-xl border bg-card p-4 hover:border-accent/40 hover:bg-accent-soft/50">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium">{c.foundReport?.description ?? 'Claim'}</p>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{c.rationale}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Submitted {timeAgo(c.createdAt)}</p>
                    </div>
                    <Badge variant={c.status === 'APPROVED' ? 'success' : 'warning'}>
                      {c.status === 'APPROVED' ? 'Approved' : c.status === 'UNDER_REVIEW' ? 'Under review' : 'Pending'}
                    </Badge>
                  </div>
                </Link>
              </li>
            ))}
              </ul>
            </section>
          ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
