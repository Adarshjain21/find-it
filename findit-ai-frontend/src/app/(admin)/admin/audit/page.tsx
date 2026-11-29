'use client';
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/components/ui/pagination';
import { ErrorState } from '@/components/ui/error-state';
import { adminApi } from '@/features/api/admin';
import { formatDateTime } from '@/lib/format';

export default function AuditLogsPage() {
  const [skip, setSkip] = React.useState(0);
  const take = 50;
  const q = useQuery({ queryKey: ['admin', 'audit', skip], queryFn: () => adminApi.auditLogs({ skip, take }) });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Activity history</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {q.isPending ? (
          <Skeleton className="h-64" />
        ) : q.isError ? (
          <ErrorState title="Could not load audit events" onRetry={() => void q.refetch()} />
        ) : !q.data?.items.length ? (
          <p className="text-sm text-muted-foreground">No audit events on this page.</p>
        ) : (
          <ul className="divide-y rounded-md border text-sm">
            {(q.data?.items as { id: string; event: string; createdAt: string; actorIp: string | null; context: Record<string, unknown> }[] | undefined)?.map((row) => (
              <li key={row.id} className="p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs">{row.event}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(row.createdAt)}</span>
                </div>
                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-accent">Event details</summary>
                  <pre className="mt-2 overflow-x-auto rounded bg-muted/50 p-3 text-xs">{JSON.stringify(row.context, null, 2)}</pre>
                </details>
              </li>
            ))}
          </ul>
        )}
        {q.data ? <Pagination skip={skip} take={take} total={q.data.total} onChange={setSkip} /> : null}
      </CardContent>
    </Card>
  );
}
