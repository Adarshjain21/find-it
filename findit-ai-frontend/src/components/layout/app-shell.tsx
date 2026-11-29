'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  PlusCircle,
  Search,
  Bell,
  FileSearch,
  Shield,
  LogOut,
  User,
  Menu,
  X,
  PackageSearch,
  HandCoins,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/lib/auth-store';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLogout } from '@/features/auth/use-auth';
import { useQuery } from '@tanstack/react-query';
import { notificationsApi } from '@/features/api/notifications';
import { BrandMark } from '@/components/shared/brand-mark';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  admin?: boolean;
}

interface NavSection {
  label?: string;
  items: NavItem[];
  admin?: boolean;
}

const SECTIONS: NavSection[] = [
  {
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: Home },
      { href: '/search', label: 'AI Search', icon: Search },
    ],
  },
  {
    label: 'Report',
    items: [
      { href: '/report/lost', label: 'Report lost', icon: PlusCircle },
      { href: '/report/found', label: 'Report found', icon: PackageSearch },
    ],
  },
  {
    label: 'Mine',
    items: [
      { href: '/reports/mine', label: 'My reports', icon: FileSearch },
      { href: '/claims/mine', label: 'My claims', icon: HandCoins },
      { href: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    label: 'Admin',
    admin: true,
    items: [{ href: '/admin', label: 'Admin area', icon: Shield, admin: true }],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const pathname = usePathname();
  const logout = useLogout();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'MODERATOR';

  const unread = useQuery({
    queryKey: ['notifications', { preview: true }],
    queryFn: () => notificationsApi.list({ take: 1, unreadOnly: true }),
    enabled: !!user,
    staleTime: 15_000,
  });

  const visibleSections = SECTIONS.filter((s) => !s.admin || isAdmin);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="flex min-h-screen bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-border/70 bg-card md:flex">
        <SidebarInner
          sections={visibleSections}
          pathname={pathname ?? ''}
          unread={unread.data?.unread ?? 0}
          user={user}
          onLogout={() => logout.mutate()}
        />
      </aside>

      {/* Mobile top bar + drawer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border/70 bg-background/85 px-4 backdrop-blur md:hidden">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <BrandMark size="h-7 w-7" />
            <span className="flex items-baseline gap-1">
              <span>FindIt</span>
              <span className="font-display text-base italic text-accent">ai</span>
            </span>
          </Link>
          <div className="flex items-center gap-1">
            <Link
              href="/notifications"
              className="relative rounded-md p-2 text-muted-foreground transition-colors hover:bg-accent-soft hover:text-accent"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {(unread.data?.unread ?? 0) > 0 ? (
                <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent" />
              ) : null}
            </Link>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>
          </div>
        </header>
        {mobileOpen ? (
          <div
            className="fixed inset-0 top-14 z-20 bg-background/80 backdrop-blur-sm md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          >
            <div
              className="absolute inset-x-0 top-0 border-b border-border/70 bg-card shadow-elev-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <SidebarInner
                sections={visibleSections}
                pathname={pathname ?? ''}
                unread={unread.data?.unread ?? 0}
                user={user}
                onLogout={() => logout.mutate()}
                compact
              />
            </div>
          </div>
        ) : null}

        <main className="flex-1 bg-muted/30">{children}</main>
      </div>
    </div>
  );
}

function SidebarInner({
  sections,
  pathname,
  unread,
  user,
  onLogout,
  compact,
}: {
  sections: NavSection[];
  pathname: string;
  unread: number;
  user: ReturnType<typeof useAuthStore.getState>['user'];
  onLogout: () => void;
  compact?: boolean;
}) {
  return (
    <>
      {!compact ? (
        <div className="flex h-16 items-center gap-2.5 border-b border-border/70 px-5 font-semibold tracking-tight">
          <BrandMark size="h-8 w-8" />
          <span className="flex items-baseline gap-1 text-base">
            <span>FindIt</span>
            <span className="font-display text-lg italic text-accent">ai</span>
          </span>
        </div>
      ) : null}
      <nav className="flex-1 space-y-5 px-3 py-4">
        {sections.map((section, i) => (
          <div key={section.label ?? i} className="space-y-1">
            {section.label ? (
              <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {section.label}
              </div>
            ) : null}
            {section.items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(item.href + '/');
              const Icon = item.icon;
              const showBadge = item.href === '/notifications' && unread > 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
                    active
                      ? 'bg-accent-soft text-accent'
                      : 'text-muted-foreground hover:bg-accent-soft/60 hover:text-foreground',
                  )}
                >
                  {active ? (
                    <span className="absolute inset-y-1 left-0 w-0.5 rounded-r-full bg-accent" />
                  ) : null}
                  <Icon
                    className={cn(
                      'h-4 w-4 shrink-0 transition-colors',
                      active ? 'text-accent' : 'text-muted-foreground group-hover:text-foreground',
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                  {showBadge ? (
                    <span className="ml-auto inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-accent-foreground">
                      {unread > 99 ? '99+' : unread}
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="border-t border-border/70 p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-accent-soft/60">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                {(user?.displayName ?? user?.email ?? 'U').slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground">
                  {user?.displayName ?? user?.email ?? 'Account'}
                </span>
                <span className="block truncate text-[11px] text-muted-foreground">
                  {user?.role?.toLowerCase() ?? 'user'}
                </span>
              </span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile">
                <User className="h-4 w-4" />
                Profile
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onLogout} className="text-destructive focus:text-destructive">
              <LogOut className="h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}

