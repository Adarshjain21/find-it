'use client';
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Pagination } from '@/components/ui/pagination';
import { adminApi } from '@/features/api/admin';
import { formatDateTime } from '@/lib/format';

export default function AuditLogsPage() {
  const [skip, setSkip] = React.useState(0);
  const take = 50;
  const q = useQuery({ queryKey: ['admin', 'audit', skip], queryFn: () => adminApi.auditLogs({ skip, take }) });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Audit logs</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {q.isPending ? (
          <Skeleton className="h-64" />
        ) : (
          <ul className="divide-y rounded-md border text-sm">
            {(q.data?.items as { id: string; event: string; createdAt: string; actorIp: string | null; context: Record<string, unknown> }[] | undefined)?.map((row) => (
              <li key={row.id} className="p-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs">{row.event}</span>
                  <span className="text-xs text-muted-foreground">{formatDateTime(row.createdAt)}</span>
                </div>
                <pre className="mt-1 overflow-x-auto rounded bg-muted/50 p-2 text-xs">{JSON.stringify(row.context, null, 2)}</pre>
              </li>
            ))}
          </ul>
        )}
        {q.data ? <Pagination skip={skip} take={take} total={q.data.total} onChange={setSkip} /> : null}
      </CardContent>
    </Card>
  );
}
