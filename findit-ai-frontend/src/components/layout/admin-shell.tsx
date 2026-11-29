'use client';
import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Gauge,
  HandCoins,
  FileSearch,
  Users,
  BarChart3,
  ScrollText,
  Terminal,
  LogOut,
  ChevronRight,
  ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/lib/auth-store';
import { useLogout } from '@/features/auth/use-auth';
import { BrandMark } from '@/components/shared/brand-mark';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
}

const NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: Gauge },
  { href: '/admin/claims', label: 'Claims', icon: HandCoins },
  { href: '/admin/reports', label: 'Reports', icon: FileSearch },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
];

/**
 * AdminShell — a deliberately different visual language from AppShell.
 *
 *  - Dark cool-neutral sidebar (not the warm paper of the user app).
 *  - Mono-forward chrome: breadcrumb, env chip, keyboard hint.
 *  - No serif anywhere. Admin is a tool, not an editorial surface.
 *  - Shows only admin routes — not the user's "Report / Mine" nav.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const pathname = usePathname() ?? '';
  const logout = useLogout();

  const activeSegment =
    NAV.slice()
      .sort((a, b) => b.href.length - a.href.length)
      .find((item) => pathname === item.href || pathname.startsWith(item.href + '/')) ?? NAV[0];

  const tailSegment = pathname.replace(activeSegment.href, '').replace(/^\//, '');

  return (
    <div className="admin-scope flex min-h-screen bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-card md:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-border px-4">
          <BrandMark
            size="h-7 w-7"
            className="bg-foreground text-background ring-1 ring-foreground/10"
          />
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-foreground">
            Admin
          </span>
        </div>

        <nav className="flex-1 space-y-0.5 px-2 py-4">
          <div className="px-2 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Operations
          </div>
          {NAV.map((item) => {
            const active = item === activeSegment;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors',
                  active
                    ? 'bg-foreground/10 text-foreground'
                    : 'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-colors',
                    active ? 'text-foreground' : 'text-muted-foreground group-hover:text-foreground',
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <div className="mt-6 px-2 pb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Escape
          </div>
          <Link
            href="/dashboard"
            className="group flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
            Back to user app
          </Link>
        </nav>

        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-md px-1.5 py-1 text-xs">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent/20 font-mono text-[11px] font-semibold text-accent">
              {(user?.displayName ?? user?.email ?? 'U').slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium text-foreground">
                {user?.displayName ?? user?.email ?? 'operator'}
              </div>
              <div className="truncate font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                {user?.role ?? 'OPERATOR'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => logout.mutate()}
              aria-label="Sign out"
              className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border bg-card/90 px-5 backdrop-blur">
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" />
            <Link href="/admin" className="transition-colors hover:text-foreground">
              admin
            </Link>
            <ChevronRight className="h-3 w-3 opacity-50" />
            <Link
              href={activeSegment.href}
              className={cn(
                'transition-colors',
                tailSegment ? 'hover:text-foreground' : 'text-foreground',
              )}
            >
              {activeSegment.label.toLowerCase()}
            </Link>
            {tailSegment ? (
              <>
                <ChevronRight className="h-3 w-3 opacity-50" />
                <span className="truncate text-foreground">{tailSegment}</span>
              </>
            ) : null}
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="hidden items-center gap-1.5 rounded-md border border-border bg-muted px-2 py-0.5 font-mono text-foreground sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              production
            </span>
            <span className="hidden font-mono text-muted-foreground md:inline">
              {user?.email}
            </span>
          </div>
        </header>

        <main className="flex-1 bg-background px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
