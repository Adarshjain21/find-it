'use client';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { claimsApi } from '@/features/api/claims';
import { timeAgo } from '@/lib/format';
import { ShieldCheck } from 'lucide-react';

export default function AdminClaimsPage() {
  const q = useQuery({ queryKey: ['claims', 'pending', 'admin'], queryFn: claimsApi.pending });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Open claims</CardTitle>
      </CardHeader>
      <CardContent>
        {q.isPending ? (
          <div className="space-y-2">
            <Skeleton className="h-16" />
            <Skeleton className="h-16" />
          </div>
        ) : (q.data?.length ?? 0) === 0 ? (
          <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="No open claims" />
        ) : (
          <ul className="space-y-2">
            {q.data!.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/claims/${c.id}`} className="block rounded-md border p-3 hover:bg-accent/5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-1 font-medium">{c.foundReport?.description ?? 'Claim'}</p>
                      <p className="line-clamp-2 text-sm text-muted-foreground">{c.rationale}</p>
                      <p className="mt-1 text-xs text-muted-foreground">Submitted {timeAgo(c.createdAt)}</p>
                    </div>
                    <Badge variant="warning">{c.status}</Badge>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
