'use client';
import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { reportsApi } from '@/features/api/reports';
import { adminApi } from '@/features/api/admin';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { timeAgo } from '@/lib/format';
import { toast } from '@/components/ui/toaster';
import { ImageThumb } from '@/components/shared/image-thumb';
import type { PaginatedResponse, Report } from '@/types/api';

export default function AdminReports() {
  const [side, setSide] = React.useState<'LOST' | 'FOUND'>('LOST');
  const [skip, setSkip] = React.useState(0);
  const take = 20;
  const qc = useQueryClient();
  const q = useQuery<PaginatedResponse<Report>>({
    queryKey: ['admin', 'reports', side, skip],
    queryFn: () =>
      (side === 'LOST'
        ? reportsApi.listLost({ take, skip })
        : reportsApi.listFound({ take, skip })) as Promise<PaginatedResponse<Report>>,
  });

  const moderate = useMutation({
    mutationFn: (p: { id: string; action: 'CLOSE' | 'REOPEN' | 'ARCHIVE' }) =>
      adminApi.moderateReport(p.id, side, p.action),
    onSuccess: () => {
      toast({ title: 'Report updated' });
      qc.invalidateQueries({ queryKey: ['admin', 'reports', side] });
    },
    onError: (err: Error) => toast({ variant: 'destructive', title: 'Update failed', description: err.message }),
  });

  return (
    <Tabs value={side} onValueChange={(v) => { setSide(v as 'LOST' | 'FOUND'); setSkip(0); }}>
      <TabsList>
        <TabsTrigger value="LOST">Lost</TabsTrigger>
        <TabsTrigger value="FOUND">Found</TabsTrigger>
      </TabsList>
      <TabsContent value={side}>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{side === 'LOST' ? 'Lost' : 'Found'} reports</CardTitle>
          </CardHeader>
          <CardContent>
            {q.isPending ? (
              <div className="space-y-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : q.isError ? (
              <ErrorState title="Could not load reports" onRetry={() => void q.refetch()} />
            ) : (q.data?.items.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Nothing to review.</p>
            ) : (
              <ul className="space-y-2">
                {q.data!.items.map((r) => (
                  <li key={r.id} className="flex items-start gap-3 rounded-md border p-3">
                    <ImageThumb imageId={r.images[0]?.id ?? r.item.images?.[0]?.id} className="h-16 w-16" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="truncate font-medium">{r.item.title}</p>
                        <div className="flex flex-wrap gap-2">
                          <ReportStatusBadge status={r.status} />
                          <Badge variant="outline">{r.college.name}</Badge>
                        </div>
                      </div>
                      <p className="line-clamp-1 text-sm text-muted-foreground">{r.description}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {timeAgo((r as unknown as { lostAt?: string; foundAt?: string }).lostAt ?? (r as unknown as { foundAt?: string }).foundAt)}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => moderate.mutate({ id: r.id, action: 'CLOSE' })}>
                          Close
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => moderate.mutate({ id: r.id, action: 'REOPEN' })}>
                          Reopen
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => moderate.mutate({ id: r.id, action: 'ARCHIVE' })}>
                          Archive
                        </Button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {q.data && q.data.total > take ? <div className="mt-4"><Pagination skip={skip} take={take} total={q.data.total} onChange={setSkip} /></div> : null}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
