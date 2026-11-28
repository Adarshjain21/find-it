'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ProtectedRoute } from '@/features/auth/protected-route';
import { cn } from '@/lib/cn';

const TABS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/claims', label: 'Claims' },
  { href: '/admin/reports', label: 'Reports' },
  { href: '/admin/users', label: 'Users' },
  { href: '/admin/analytics', label: 'Analytics' },
  { href: '/admin/audit', label: 'Audit logs' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <ProtectedRoute roles={['ADMIN', 'MODERATOR']}>
      <div className="container space-y-6 py-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
          <p className="text-sm text-muted-foreground">Moderation, verification, and analytics.</p>
        </header>
        <nav className="flex flex-wrap gap-1 border-b">
          {TABS.map((t) => {
            const active = pathname === t.href;
            return (
              <Link
                key={t.href}
                href={t.href}
                className={cn(
                  '-mb-px rounded-t-md border border-transparent px-3 py-2 text-sm',
                  active ? 'border-border border-b-background bg-background font-medium' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </ProtectedRoute>
  );
}
