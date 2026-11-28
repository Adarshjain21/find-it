'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { EmptyState } from '@/components/ui/empty-state';
import { notificationsApi } from '@/features/api/notifications';
import { timeAgo, formatDateTime } from '@/lib/format';
import type { Notification, NotificationType } from '@/types/api';
import { Bell, Check, CheckCheck } from 'lucide-react';

const TYPE_BADGE: Record<NotificationType, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'secondary' }> = {
  MATCH_FOUND: { label: 'Match', variant: 'default' },
  STRONG_MATCH: { label: 'Strong match', variant: 'success' },
  CLAIM_APPROVED: { label: 'Claim approved', variant: 'success' },
  CLAIM_REJECTED: { label: 'Claim rejected', variant: 'destructive' },
  HANDOVER_COMPLETED: { label: 'Handover', variant: 'success' },
  ADMIN_ANNOUNCEMENT: { label: 'Admin', variant: 'secondary' },
};

export default function NotificationsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => notificationsApi.list({ take: 50 }) });

  const markRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
  const markAll = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="container space-y-6 py-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        <Button variant="outline" size="sm" onClick={() => markAll.mutate()} disabled={markAll.isPending}>
          <CheckCheck className="h-4 w-4" /> Mark all read
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4" />
            Recent{' '}
            {q.data?.unread ? (
              <Badge variant="default">{q.data.unread} unread</Badge>
            ) : null}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {q.isPending ? (
            <div className="space-y-2">
              <Skeleton className="h-16" />
              <Skeleton className="h-16" />
            </div>
          ) : (q.data?.items.length ?? 0) === 0 ? (
            <EmptyState icon={<Bell className="h-6 w-6" />} title="No notifications yet" />
          ) : (
            <ul className="space-y-2">
              {q.data!.items.map((n) => (
                <NotifRow key={n.id} n={n} onRead={() => markRead.mutate(n.id)} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function NotifRow({ n, onRead }: { n: Notification; onRead: () => void }) {
  const b = TYPE_BADGE[n.type];
  return (
    <li
      className={`flex items-start gap-3 rounded-md border p-3 ${n.readAt ? 'bg-background' : 'bg-accent/5'}`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Badge variant={b.variant}>{b.label}</Badge>
          <p className="truncate font-medium">{n.title}</p>
        </div>
        <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
        <p className="mt-1 text-xs text-muted-foreground" title={formatDateTime(n.createdAt)}>
          {timeAgo(n.createdAt)}
        </p>
      </div>
      {!n.readAt ? (
        <Button size="sm" variant="ghost" onClick={onRead}>
          <Check className="h-4 w-4" /> Mark read
        </Button>
      ) : null}
    </li>
  );
}
