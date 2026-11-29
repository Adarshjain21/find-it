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
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-lg">
      <div className="container flex min-h-16 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-[15px] font-semibold tracking-tight">
          <BrandMark size="size-8" />
          <span>
            FindIt <span className="font-display italic text-accent">AI</span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="order-last flex w-full gap-6 text-sm text-muted-foreground sm:order-none sm:w-auto"
        >
          <Link
            href="/search"
            aria-current={pathname === '/search' ? 'page' : undefined}
            className="py-2 transition-colors hover:text-foreground"
          >
            Search
          </Link>
          <Link
            href="/how-it-works"
            aria-current={pathname === '/how-it-works' ? 'page' : undefined}
            className="py-2 transition-colors hover:text-foreground"
          >
            How it works
          </Link>
          {pathname === '/' ? (
            <a href="#faq" className="py-2 transition-colors hover:text-foreground">
              FAQ
            </a>
          ) : null}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          {user ? (
            <Button asChild size="sm" className="bg-accent text-white hover:bg-accent-deep">
              <Link href="/dashboard">Open dashboard</Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild size="sm" className="bg-accent text-white hover:bg-accent-deep">
                <Link href="/register">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
