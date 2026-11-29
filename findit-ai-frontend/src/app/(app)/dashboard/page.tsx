'use client';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/shared/stat-card';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { EmptyState } from '@/components/ui/empty-state';
import { ImageThumb } from '@/components/shared/image-thumb';
import { analyticsApi } from '@/features/api/admin';
import { reportsApi } from '@/features/api/reports';
import { notificationsApi } from '@/features/api/notifications';
import { timeAgo } from '@/lib/format';
import { useAuthStore } from '@/lib/auth-store';
import { Boxes, PackageSearch, Search, HandCoins, Bell, Megaphone, PlusCircle, Sparkles } from 'lucide-react';

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const overview = useQuery({
    queryKey: ['analytics', 'overview', user?.collegeId],
    queryFn: () => analyticsApi.overview(user?.collegeId ?? undefined),
    enabled: !!user,
  });
  const recentLost = useQuery({ queryKey: ['lost-reports', 'recent'], queryFn: () => reportsApi.listLost({ take: 5 }) });
  const recentFound = useQuery({ queryKey: ['found-reports', 'recent'], queryFn: () => reportsApi.listFound({ take: 5 }) });
  const notifications = useQuery({ queryKey: ['notifications', 'recent'], queryFn: () => notificationsApi.list({ take: 5 }) });

  return (
    <div className="container space-y-8 py-8 md:py-10">
      <header className="relative overflow-hidden rounded-3xl bg-[#102e25] p-6 text-white sm:p-9">
        <div>
          <p className="text-sm font-medium text-emerald-200">
            {greeting()}{user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}
          </p>
          <h1 className="mt-2 max-w-xl text-3xl font-semibold sm:text-5xl">Campus lost and found</h1>
          <p className="mt-3 max-w-lg text-emerald-50/80">Search for an item or create a report to get notified about possible matches.</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild className="bg-white text-[#102e25] hover:bg-emerald-100">
            <Link href="/search">
              <Search className="h-4 w-4" />
              Search items
            </Link>
          </Button>
          <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/report/lost">
              <PlusCircle className="h-4 w-4" />
              Report a lost item
            </Link>
          </Button>
          <Button asChild variant="outline" className="border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white">
            <Link href="/report/found"><Boxes /> Report a found item</Link>
          </Button>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overview.isPending ? (
          <>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </>
        ) : overview.data ? (
          <>
            <StatCard label="Lost reports" value={overview.data.lost} icon={PackageSearch} tone="info" />
            <StatCard label="Found reports" value={overview.data.found} icon={Boxes} tone="success" />
            <StatCard label="Match candidates" value={overview.data.matched} icon={Sparkles} tone="default" />
            <StatCard
              label="Recovery rate"
              value={`${overview.data.recoveryRate}%`}
              icon={HandCoins}
              tone="success"
              hint={`${overview.data.returned} returned · ${overview.data.pendingClaims} pending claims`}
            />
          </>
        ) : null}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <RecentCard
          title="Recent lost reports"
          icon={PackageSearch}
          viewAllHref="/search?side=LOST"
          viewAllLabel="Search lost items"
          emptyIcon={<PackageSearch className="h-6 w-6" />}
          emptyTitle="No lost reports yet"
          loading={recentLost.isPending}
          items={(recentLost.data?.items ?? []).map((r) => ({
            id: r.id,
            href: `/reports/lost/${r.id}`,
            title: r.item.title,
            description: r.description,
            at: r.lostAt,
            status: r.status,
            imageId: r.images[0]?.id ?? r.item.images?.[0]?.id,
          }))}
        />
        <RecentCard
          title="Recent found reports"
          icon={Boxes}
          viewAllHref="/search"
          viewAllLabel="Search found items"
          emptyIcon={<Boxes className="h-6 w-6" />}
          emptyTitle="No found reports yet"
          loading={recentFound.isPending}
          items={(recentFound.data?.items ?? []).map((r) => ({
            id: r.id,
            href: `/reports/found/${r.id}`,
            title: r.item.title,
            description: r.description,
            at: r.foundAt,
            status: r.status,
            imageId: r.images[0]?.id ?? r.item.images?.[0]?.id,
          }))}
        />
      </section>

      <section>
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2 text-base">
              <Bell className="h-4 w-4 text-muted-foreground" />
              Recent notifications
            </CardTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/notifications">View all</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {notifications.isPending ? (
              <>
                <Skeleton className="h-14 rounded-lg" />
                <Skeleton className="h-14 rounded-lg" />
              </>
            ) : (notifications.data?.items.length ?? 0) === 0 ? (
              <EmptyState
                icon={<Megaphone className="h-6 w-6" />}
                title="Nothing yet"
                description="We'll notify you here when matches or claims update."
              />
            ) : (
              notifications.data!.items.map((n) => (
                <div
                  key={n.id}
                  className="rounded-lg border border-border/70 bg-background p-3.5 transition-colors hover:border-accent/30"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {!n.readAt ? (
                          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                        ) : null}
                        <p className="truncate text-sm font-medium">{n.title}</p>
                      </div>
                      <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(n.createdAt)}</span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

interface RecentItem {
  id: string;
  href: string;
  title: string;
  description: string;
  at: string | Date;
  status: Parameters<typeof ReportStatusBadge>[0]['status'];
  imageId?: string;
}

function RecentCard({
  title,
  icon: Icon,
  viewAllHref,
  viewAllLabel,
  emptyIcon,
  emptyTitle,
  loading,
  items,
}: {
  title: string;
  icon: typeof PackageSearch;
  viewAllHref: string;
  viewAllLabel: string;
  emptyIcon: React.ReactNode;
  emptyTitle: string;
  loading: boolean;
  items: RecentItem[];
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2 text-base">
          <Icon className="h-4 w-4 text-muted-foreground" />
          {title}
        </CardTitle>
        <Button asChild variant="ghost" size="sm">
          <Link href={viewAllHref}>{viewAllLabel}</Link>
        </Button>
      </CardHeader>
      <CardContent className="space-y-2">
        {loading ? (
          <>
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
          </>
        ) : items.length === 0 ? (
          <EmptyState icon={emptyIcon} title={emptyTitle} />
        ) : (
          items.map((r) => (
            <Link
              key={r.id}
              href={r.href}
              className="group flex gap-3 rounded-lg border border-border/70 bg-background p-3 transition-all hover:border-accent/40 hover:bg-accent-soft/40"
            >
              <ImageThumb imageId={r.imageId} className="h-14 w-14 shrink-0 rounded-md" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <ReportStatusBadge status={r.status} />
                </div>
                <p className="line-clamp-1 text-xs text-muted-foreground">{r.description}</p>
                <p className="mt-1 text-xs text-muted-foreground">{timeAgo(r.at)}</p>
              </div>
            </Link>
          ))
        )}
      </CardContent>
    </Card>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

