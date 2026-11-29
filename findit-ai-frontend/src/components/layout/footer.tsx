import Link from 'next/link';
import { BrandMark } from '@/components/shared/brand-mark';

const groups: { title: string; links: [string, string][] }[] = [
  {
    title: 'Product',
    links: [
      ['/search', 'Search campus'],
      ['/report/lost', 'Report lost'],
      ['/report/found', 'Report found'],
      ['/how-it-works', 'How it works'],
    ],
  },
  {
    title: 'Trust',
    links: [
      ['/#faq', 'FAQ'],
      ['/brand-kit', 'Brand kit'],
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-border bg-card/60">
      <div className="container grid gap-12 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Link href="/" className="flex items-center gap-2.5 text-[15px] font-semibold tracking-tight">
            <BrandMark size="size-8" />
            <span>
              FindIt <span className="font-display italic text-accent">AI</span>
            </span>
          </Link>
          <p className="mt-5 font-display text-2xl leading-tight text-foreground">
            Your campus <span className="italic text-accent">found it</span> before you panicked.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Lost-and-found reunification for Indian college campuses. Built with
            care, deployed per-college, scoped to your students only.
          </p>
        </div>

        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title} className="flex flex-col gap-3">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
              {g.title}
            </p>
            <ul className="flex flex-col gap-2 text-sm">
              {g.links.map(([href, label]) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="text-foreground/80 transition-colors hover:text-accent"
                  >
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border/60">
        <div className="container flex flex-wrap items-center justify-between gap-3 py-5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground">
          <p>FindIt AI · v1.0 · 2026</p>
          <p>Made for campuses, not for ads.</p>
        </div>
      </div>
    </footer>
  );
}
