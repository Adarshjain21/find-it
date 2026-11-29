'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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
  // The backend's /{kind}-reports?q= doesn't filter by user; we filter client-side after fetching
  // a reasonable window (the typical demo user has few reports). For production at scale, add
  // a dedicated /users/me/reports endpoint. Documented in docs/FRONTEND_INTEGRATION.md.
  const lost = useQuery({ queryKey: ['lost-reports', 'mine', user?.id], queryFn: () => reportsApi.listLost({ take: 50 }) });
  const found = useQuery({ queryKey: ['found-reports', 'mine', user?.id], queryFn: () => reportsApi.listFound({ take: 50 }) });

  const myLost = (lost.data?.items ?? []).filter((r) => r.userId === user?.id);
  const myFound = (found.data?.items ?? []).filter((r) => r.userId === user?.id);

  return (
    <div className="container space-y-6 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">My reports</h1>
        <p className="text-sm text-muted-foreground">Everything you've reported, grouped by type.</p>
      </header>
      <Tabs defaultValue="lost">
        <TabsList>
          <TabsTrigger value="lost">Lost ({myLost.length})</TabsTrigger>
          <TabsTrigger value="found">Found ({myFound.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="lost">
          <ReportsList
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
          />
        </TabsContent>
        <TabsContent value="found">
          <ReportsList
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
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ReportsList({
  loading,
  rows,
}: {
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
      <EmptyState icon={<PackageSearch className="h-6 w-6" />} title="Nothing here yet" />
    );
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <Link
          key={r.id}
          href={`/reports/${r.kind}/${r.id}`}
          className="flex gap-3 rounded-md border p-3 hover:bg-accent/5"
        >
          <ImageThumb imageId={r.imageId} className="h-16 w-16" />
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="truncate font-medium">{r.title}</p>
              <ReportStatusBadge status={r.status} />
            </div>
            <p className="line-clamp-1 text-sm text-muted-foreground">{r.description}</p>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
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
