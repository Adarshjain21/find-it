'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, ClipboardList, FileSearch, Handshake, LayoutDashboard, LogOut, Menu, PackageCheck, Search, Shield, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { BrandMark } from '@/components/shared/brand-mark';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { notificationsApi } from '@/features/api/notifications';
import { useLogout } from '@/features/auth/use-auth';
import { useAuthStore } from '@/lib/auth-store';
import { cn } from '@/lib/cn';

const sections = [
  { label: 'Workspace', links: [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/search', label: 'Search items', icon: Search },
    { href: '/notifications', label: 'Notifications', icon: Bell },
  ] },
  { label: 'Report an item', links: [
    { href: '/report/lost', label: 'Report lost', icon: FileSearch },
    { href: '/report/found', label: 'Report found', icon: PackageCheck },
  ] },
  { label: 'Your activity', links: [
    { href: '/reports/mine', label: 'My reports', icon: ClipboardList },
    { href: '/claims/mine', label: 'My claims', icon: Handshake },
  ] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname() ?? '';
  const logout = useLogout();
  const unread = useQuery({
    queryKey: ['notifications', { preview: true }],
    queryFn: () => notificationsApi.list({ take: 1, unreadOnly: true }),
    enabled: !!user,
    staleTime: 15_000,
  });

  const unreadCount = unread.data?.unread ?? 0;
  const canAdmin = user?.role === 'ADMIN' || user?.role === 'MODERATOR' || user?.role === 'SUPER_ADMIN';

  function isActive(href: string) {
    if (href === '/claims/mine') return pathname.startsWith('/claims/');
    if (href === '/reports/mine') return pathname.startsWith('/reports/') || pathname.startsWith('/matches/');
    return pathname === href;
  }

  function navigation(onSelect?: () => void) {
    return (
      <nav aria-label="Workspace navigation" className="space-y-5 px-3 py-4">
        {sections.map(({ label, links }) => (
          <div key={label}>
            <p className="px-3 pb-2 text-xs font-semibold text-muted-foreground">{label}</p>
            {links.map(({ href, label: itemLabel, icon: Icon }) => (
              <Link key={href} href={href} onClick={onSelect} aria-current={isActive(href) ? 'page' : undefined}
                className={cn('flex min-h-10 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium',
                  isActive(href) ? 'bg-accent-soft text-accent' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                <Icon className="size-4 shrink-0" /> {itemLabel}
                {href === '/notifications' && unreadCount > 0 ? (
                  <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-xs text-accent-foreground">{unreadCount > 99 ? '99+' : unreadCount}</span>
                ) : null}
              </Link>
            ))}
          </div>
        ))}
        {canAdmin ? <Link href="/admin" onClick={onSelect} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-accent hover:bg-accent-soft"><Shield className="size-4" /> Campus admin</Link> : null}
      </nav>
    );
  }

  function account(onSelect?: () => void) {
    return (
      <div className="border-t p-3">
        <div className="mb-2 truncate px-3 text-sm font-semibold">{user?.displayName ?? user?.email ?? 'Account'}</div>
        <div className="flex gap-1">
          <Button asChild variant="ghost" size="sm"><Link href="/profile" onClick={onSelect}><User /> Profile</Link></Button>
          <Button variant="ghost" size="sm" onClick={() => logout.mutate()}><LogOut /> Log out</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen md:flex">
      <a href="#main-content" className="sr-only z-50 bg-card p-3 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r bg-card md:flex lg:w-60">
        <Link href="/dashboard" className="flex min-h-16 items-center gap-2.5 border-b px-5 font-semibold"><BrandMark size="size-8" /> FindIt AI</Link>
        <div className="flex-1 overflow-y-auto">{navigation()}</div>
        {account()}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-card/95 px-4 backdrop-blur md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2 font-semibold"><BrandMark size="size-7" /> FindIt AI</Link>
          <MobileMenu key={pathname} render={(close) => <>{navigation(close)}{account(close)}</>} />
        </header>
        <main id="main-content" className="pb-20 md:pb-0">{children}</main>
        <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden">
          {[sections[0].links[0], sections[0].links[1], sections[2].links[0], sections[0].links[2]].map(({ href, icon: Icon }, index) => (
            <Link key={href} href={href} aria-current={isActive(href) ? 'page' : undefined}
              className={cn('relative flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-xs font-medium',
                isActive(href) ? 'bg-accent-soft text-accent' : 'text-muted-foreground')}>
              <Icon className="size-5" /> {['Home', 'Search', 'Reports', 'Updates'][index]}
              {href === '/notifications' && unreadCount > 0 ? <span className="absolute right-[28%] top-2 size-2 rounded-full bg-accent"><span className="sr-only">{unreadCount} unread</span></span> : null}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}

function MobileMenu({ render }: { render: (close: () => void) => React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="icon" variant="ghost" aria-label="Open navigation"><Menu /></Button></DialogTrigger>
      <DialogContent aria-describedby={undefined} className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm gap-0 overflow-y-auto p-0">
        <DialogTitle className="border-b px-5 py-4">Navigation</DialogTitle>
        {render(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}
