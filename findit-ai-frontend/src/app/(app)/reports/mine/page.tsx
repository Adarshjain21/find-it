'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Pagination } from '@/components/ui/pagination';
import { ImageThumb } from '@/components/shared/image-thumb';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { reportsApi } from '@/features/api/reports';
import { useAuthStore } from '@/lib/auth-store';
import { formatDateTime, timeAgo } from '@/lib/format';
import { PackageSearch } from 'lucide-react';

export default function MyReportsPage() {
  const user = useAuthStore((s) => s.user);
  const [lostSkip, setLostSkip] = useState(0);
  const [foundSkip, setFoundSkip] = useState(0);
  const take = 20;
  const lost = useQuery({ queryKey: ['lost-reports', 'mine', user?.id, lostSkip], queryFn: () => reportsApi.listLost({ mine: 'true', skip: lostSkip, take }) });
  const found = useQuery({ queryKey: ['found-reports', 'mine', user?.id, foundSkip], queryFn: () => reportsApi.listFound({ mine: 'true', skip: foundSkip, take }) });

  const myLost = lost.data?.items ?? [];
  const myFound = found.data?.items ?? [];

  return (
    <div className="container space-y-6 py-8">
      <header>
        <h1 className="text-3xl font-semibold sm:text-4xl">My reports</h1>
        <p className="mt-2 text-muted-foreground">Track the items you’ve reported and review possible matches.</p>
      </header>
      <Tabs defaultValue="lost">
        <TabsList>
          <TabsTrigger value="lost">Lost {lost.data ? `(${lost.data.total})` : ''}</TabsTrigger>
          <TabsTrigger value="found">Found {found.data ? `(${found.data.total})` : ''}</TabsTrigger>
        </TabsList>
        <TabsContent value="lost" className="space-y-4">
          {lost.isError ? <ErrorState title="Could not load lost reports" onRetry={() => void lost.refetch()} /> : <ReportsList
            kind="lost"
            loading={lost.isPending}
            rows={myLost.map((r) => ({
              id: r.id,
              kind: 'lost' as const,
              title: r.item.title,
              description: r.description,
              status: r.status,
              at: r.lostAt,
              imageId: r.images[0]?.id ?? r.item.images?.[0]?.id,
              collegeName: r.college.name,
              locationName: r.lastSeenLocation?.name,
            }))}
          />}
          {lost.data && lost.data.total > take ? <Pagination skip={lostSkip} take={take} total={lost.data.total} onChange={setLostSkip} /> : null}
        </TabsContent>
        <TabsContent value="found" className="space-y-4">
          {found.isError ? <ErrorState title="Could not load found reports" onRetry={() => void found.refetch()} /> : <ReportsList
            kind="found"
            loading={found.isPending}
            rows={myFound.map((r) => ({
              id: r.id,
              kind: 'found' as const,
              title: r.item.title,
              description: r.description,
              status: r.status,
              at: r.foundAt,
              imageId: r.images[0]?.id ?? r.item.images?.[0]?.id,
              collegeName: r.college.name,
              locationName: r.foundLocation?.name,
            }))}
          />}
          {found.data && found.data.total > take ? <Pagination skip={foundSkip} take={take} total={found.data.total} onChange={setFoundSkip} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReportsList({
  kind,
  loading,
  rows,
}: {
  kind: 'lost' | 'found';
  loading: boolean;
  rows: {
    id: string;
    kind: 'lost' | 'found';
    title: string;
    description: string;
    status: import('@/types/api').ReportStatus;
    at: string;
    imageId?: string;
    collegeName: string;
    locationName?: string;
  }[];
}) {
  if (loading)
    return (
      <div className="space-y-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  if (rows.length === 0)
    return (
      <EmptyState icon={<PackageSearch className="h-6 w-6" />} title={`No ${kind} reports yet`}
        action={<Button asChild><Link href={`/report/${kind}`}>Report a {kind} item</Link></Button>} />
    );
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <Link
          key={r.id}
          href={`/reports/${r.kind}/${r.id}`}
          className="flex gap-3 rounded-xl border bg-card p-4 hover:border-accent/40 hover:bg-accent-soft/50"
        >
          <ImageThumb imageId={r.imageId} className="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate font-medium">{r.title}</p>
              <ReportStatusBadge status={r.status} />
            </div>
            <p className="line-clamp-1 text-sm text-muted-foreground">{r.description}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>{r.collegeName}</span>
              {r.locationName ? <><span>·</span><span>{r.locationName}</span></> : null}
              <span>·</span>
              <span title={formatDateTime(r.at)}>{timeAgo(r.at)}</span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
