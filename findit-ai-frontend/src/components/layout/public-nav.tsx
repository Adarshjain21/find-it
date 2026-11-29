'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/shared/brand-mark';

export function PublicNav() {
  const user = useAuthStore((state) => state.user);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur">
      <div className="container flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <BrandMark size="size-8" /> FindIt AI
        </Link>
        <nav aria-label="Primary" className="order-last flex w-full gap-5 text-sm font-medium text-muted-foreground sm:order-none sm:w-auto">
          <Link href="/search" aria-current={pathname === '/search' ? 'page' : undefined} className="py-2 hover:text-accent">Search</Link>
          <Link href="/how-it-works" aria-current={pathname === '/how-it-works' ? 'page' : undefined} className="py-2 hover:text-accent">How it works</Link>
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <Button asChild size="sm"><Link href="/dashboard">Dashboard</Link></Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm"><Link href="/login">Log in</Link></Button>
              <Button asChild size="sm"><Link href="/register">Sign up</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
