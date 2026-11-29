'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, ClipboardList, FileSearch, Gauge, LogOut, ScrollText, Users } from 'lucide-react';
import { BrandMark } from '@/components/shared/brand-mark';
import { Button } from '@/components/ui/button';
import { useLogout } from '@/features/auth/use-auth';
import { cn } from '@/lib/cn';

const sections = [
  { href: '/admin', label: 'Overview', icon: Gauge },
  { href: '/admin/claims', label: 'Claims', icon: ClipboardList },
  { href: '/admin/reports', label: 'Reports', icon: FileSearch },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? '';
  const logout = useLogout();
  const current = sections.find(({ href }) => pathname === href || (href !== '/admin' && pathname.startsWith(href + '/')));

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b bg-card md:sticky md:top-0 md:flex md:h-dvh md:w-56 md:shrink-0 md:flex-col md:border-b-0 md:border-r">
        <header className="flex items-center justify-between gap-3 px-4 py-4">
          <Link href="/admin" className="flex items-center gap-2.5 font-semibold"><BrandMark size="size-8" /> Campus admin</Link>
          <Link href="/dashboard" className="text-sm font-medium text-accent hover:underline md:hidden">Student view</Link>
        </header>
        <nav aria-label="Admin navigation" className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-1 md:flex-col md:overflow-y-auto md:pt-3">
          {sections.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={current?.href === href ? 'page' : undefined}
              className={cn('flex shrink-0 items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium',
                current?.href === href ? 'bg-accent-soft text-accent' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
              <Icon className="size-4" /> {label}
            </Link>
          ))}
        </nav>
        <div className="hidden space-y-2 border-t p-3 md:block">
          <Button variant="outline" className="w-full" asChild><Link href="/dashboard">Student view</Link></Button>
          <Button variant="ghost" className="w-full" onClick={() => logout.mutate()}><LogOut /> Log out</Button>
        </div>
      </aside>
      <main id="main-content" className="min-w-0 flex-1 px-4 py-7 sm:px-7 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-7xl space-y-6">
          <header>
            {pathname.startsWith('/admin/claims/') ? <Link href="/admin/claims" className="mb-3 inline-block text-sm font-medium text-accent hover:underline">All claims</Link> : null}
            <h1 className="text-3xl font-semibold sm:text-4xl">{pathname.startsWith('/admin/claims/') ? 'Claim review' : current?.label}</h1>
          </header>
          {children}
        </div>
      </main>
    </div>
  );
}
