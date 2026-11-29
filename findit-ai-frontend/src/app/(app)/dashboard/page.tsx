'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Bell, ClipboardList, MapPin, PackageCheck, Search, ScanSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ImageThumb } from '@/components/shared/image-thumb';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { analyticsApi } from '@/features/api/admin';
import { notificationsApi } from '@/features/api/notifications';
import { reportsApi } from '@/features/api/reports';
import { timeAgo } from '@/lib/format';
import { useAuthStore } from '@/lib/auth-store';
import type { ReportStatus } from '@/types/api';

export default function DashboardPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const firstName = user?.displayName?.trim().split(/\s+/)[0];
  const overview = useQuery({
    queryKey: ['analytics', 'overview', user?.collegeId],
    queryFn: () => analyticsApi.overview(user?.collegeId ?? undefined),
    enabled: !!user,
  });
  const lost = useQuery({ queryKey: ['lost-reports', 'recent'], queryFn: () => reportsApi.listLost({ take: 5 }) });
  const found = useQuery({ queryKey: ['found-reports', 'recent'], queryFn: () => reportsApi.listFound({ take: 5 }) });
  const notifications = useQuery({ queryKey: ['notifications', 'recent'], queryFn: () => notificationsApi.list({ take: 5 }) });

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-sm font-medium text-accent"><MapPin className="size-4" /> Campus lost and found</p>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{firstName ? `Welcome, ${firstName}` : 'Your dashboard'}</h1>
        </div>
        <Button asChild variant="outline"><Link href="/reports/mine"><ClipboardList /> My reports</Link></Button>
      </header>

      <section aria-label="Search and reporting" className="grid gap-3 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-accent/20 bg-accent-soft p-5 sm:p-6">
          <h2 className="text-xl font-semibold">Find an item</h2>
          <form className="mt-4 flex flex-wrap gap-2 sm:flex-nowrap" onSubmit={(event) => {
            event.preventDefault();
            const query = String(new FormData(event.currentTarget).get('q') ?? '').trim();
            router.push(query.length >= 2 ? `/search?${new URLSearchParams({ q: query })}` : '/search');
          }}>
            <label htmlFor="dashboard-search" className="sr-only">Describe the item</label>
            <input id="dashboard-search" name="q" type="search" minLength={2} maxLength={4000}
              placeholder="e.g. Blue backpack near the library"
              className="min-h-11 min-w-0 flex-[1_1_12rem] rounded-lg border border-input bg-card px-3 text-base outline-none focus:ring-2 focus:ring-ring" />
            <Button type="submit"><Search /> Search items</Button>
          </form>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <ReportAction href="/report/lost" title="Report a lost item" description="Get updates on possible matches" icon={ScanSearch} />
          <ReportAction href="/report/found" title="Report a found item" description="Help someone get their item back" icon={PackageCheck} />
        </div>
      </section>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-2xl border bg-card" aria-labelledby="recent-reports">
          <Tabs defaultValue="found">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5">
              <h2 id="recent-reports" className="text-lg font-semibold">Recent campus reports</h2>
              <TabsList aria-label="Report type">
                <TabsTrigger value="found">Found</TabsTrigger>
                <TabsTrigger value="lost">Lost</TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value="found" className="mt-0">
              <ReportList kind="found" loading={found.isPending} failed={found.isError} onRetry={() => void found.refetch()}
                items={(found.data?.items ?? []).map((report) => ({
                  id: report.id, title: report.item.title, description: report.description, status: report.status,
                  at: report.foundAt, location: report.foundLocation?.name,
                  imageId: report.images?.[0]?.id ?? report.item.images?.[0]?.id,
                }))} />
            </TabsContent>
            <TabsContent value="lost" className="mt-0">
              <ReportList kind="lost" loading={lost.isPending} failed={lost.isError} onRetry={() => void lost.refetch()}
                items={(lost.data?.items ?? []).map((report) => ({
                  id: report.id, title: report.item.title, description: report.description, status: report.status,
                  at: report.lostAt, location: report.lastSeenLocation?.name,
                  imageId: report.images?.[0]?.id ?? report.item.images?.[0]?.id,
                }))} />
            </TabsContent>
          </Tabs>
        </section>

        <section aria-labelledby="dashboard-updates" className="rounded-2xl border bg-card">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4 sm:px-5">
            <h2 id="dashboard-updates" className="text-lg font-semibold">Your updates</h2>
            <Link href="/notifications" className="text-sm font-semibold text-accent hover:underline">All notifications</Link>
          </header>
          {notifications.isPending ? <Skeleton className="m-4 h-16" /> : notifications.isError ? (
            <ErrorState className="m-4" title="Could not load updates" onRetry={() => void notifications.refetch()} />
          ) : !notifications.data?.items.length ? (
            <p className="flex items-center gap-3 p-5 text-sm text-muted-foreground"><Bell className="size-4 shrink-0" /> Match and claim updates will appear here.</p>
          ) : (
            <ul className="divide-y">
              {notifications.data.items.slice(0, 3).map((notification) => (
                <li key={notification.id} className="px-4 py-3 sm:px-5">
                  <p className="text-sm font-semibold">{notification.title}{!notification.readAt ? <span className="ml-2 inline-block size-2 rounded-full bg-accent"><span className="sr-only">Unread</span></span> : null}</p>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{notification.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{timeAgo(notification.createdAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {overview.data ? (
        <section aria-labelledby="campus-overview" className="rounded-2xl border bg-card p-4 sm:p-5">
          <h2 id="campus-overview" className="text-base font-semibold">Campus overview</h2>
          <dl className="mt-3 grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
            {[
              ['Lost reports', overview.data.lost],
              ['Found reports', overview.data.found],
              ['Potential matches', overview.data.matched],
              ['Recovery rate', `${overview.data.recoveryRate}%`],
            ].map(([label, value]) => (
              <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-1 text-xl font-semibold tabular-nums">{value}</dd></div>
            ))}
          </dl>
        </section>
      ) : null}
    </div>
  );
}

function ReportAction({ href, title, description, icon: Icon }: { href: string; title: string; description: string; icon: typeof ScanSearch }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 hover:border-accent/40 hover:bg-accent-soft/40 sm:px-5">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent"><Icon className="size-5" /></span>
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-sm text-muted-foreground">{description}</span></span>
    </Link>
  );
}

interface ReportRow {
  id: string;
  title: string;
  description: string;
  status: ReportStatus;
  at: string;
  location?: string;
  imageId?: string;
}

function ReportList({ kind, items, loading, failed, onRetry }: { kind: 'lost' | 'found'; items: ReportRow[]; loading: boolean; failed: boolean; onRetry: () => void }) {
  if (loading) return <Skeleton className="m-4 h-20" />;
  if (failed) return <ErrorState className="m-4" title="Could not load reports" onRetry={onRetry} />;
  return (
    <>
      {items.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No {kind} reports yet.</p> : (
        <ul className="divide-y">
          {items.map((item) => (
            <li key={item.id}>
              <Link href={`/reports/${kind}/${item.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-accent-soft/50 sm:px-5">
                {item.imageId ? <ImageThumb imageId={item.imageId} className="size-11 shrink-0 rounded-lg" /> : (
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><ClipboardList className="size-5" /></span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                    <p className="min-w-0 truncate font-semibold">{item.title}</p>
                    <ReportStatusBadge status={item.status} />
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{item.location ?? item.description} · {timeAgo(item.at)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="border-t px-4 py-3 sm:px-5">
        <Link className="text-sm font-semibold text-accent hover:underline" href={kind === 'lost' ? '/search?side=LOST' : '/search'}>Search {kind} items</Link>
      </div>
    </>
  );
}
