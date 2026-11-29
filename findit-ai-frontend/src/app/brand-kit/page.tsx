import Link from 'next/link';
import { Search } from 'lucide-react';
import { Footer } from '@/components/layout/footer';
import { PublicNav } from '@/components/layout/public-nav';
import { BrandMark } from '@/components/shared/brand-mark';
import { ReportStatusBadge } from '@/components/shared/report-status-badge';
import { Button } from '@/components/ui/button';

export const metadata = { title: 'Brand kit' };

const palette = [
  { name: 'Deep forest', token: '--foreground', value: '162 34% 11%', use: 'Headings, body text, and the mark' },
  { name: 'FindIt emerald', token: '--accent', value: '161 72% 28%', use: 'Primary actions, links, and the locator dot' },
  { name: 'Mint', token: '--accent-soft', value: '156 48% 92%', use: 'Selected items and tinted highlights' },
  { name: 'Ember', token: '--accent-2', value: '32 92% 52%', use: 'Reserved secondary accent — warnings, badges' },
  { name: 'Cream', token: '--background', value: '150 24% 97%', use: 'Page background' },
  { name: 'Paper', token: '--card', value: '0 0% 100%', use: 'Cards, forms, and elevated surfaces' },
];

export default function BrandKitPage() {
  return (
    <>
      <PublicNav />
      <main className="container space-y-12 py-10 sm:space-y-16 sm:py-16">
        <header className="grid items-center gap-8 overflow-hidden rounded-3xl bg-foreground p-6 text-background sm:p-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] opacity-70">FindIt AI</p>
            <h1 className="mt-3 font-display text-5xl font-medium tracking-tight sm:text-6xl">
              Brand kit
            </h1>
            <p className="mt-4 max-w-sm text-lg leading-relaxed opacity-85">
              The cream canvas, emerald locator, and quiet editorial type that
              carry FindIt AI across every campus screen.
            </p>
          </div>
          <div className="flex min-h-40 items-center justify-center gap-4 rounded-2xl border border-background/20 bg-background/5 p-6 backdrop-blur-sm">
            <BrandMark size="size-14 sm:size-16" className="bg-background text-foreground" />
            <span className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
              FindIt AI
            </span>
          </div>
        </header>

        <section aria-labelledby="brand-logo">
          <h2 id="brand-logo" className="font-display text-3xl font-medium tracking-tight">
            Logo
          </h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            The mark is an editorial capital <strong>F</strong> with its lower
            bar lifted out and replaced by a glowing locator dot — letter,
            drop-pin, and found-signal in one shape. Pair with the wordmark in
            headers; use alone where space is tight.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <figure className="overflow-hidden rounded-2xl border bg-card">
              <div className="flex min-h-36 items-center justify-center gap-3">
                <BrandMark size="size-12" />
                <span className="font-display text-2xl font-medium tracking-tight">
                  FindIt AI
                </span>
              </div>
              <figcaption className="border-t px-4 py-3 text-sm font-medium">
                Logo with wordmark
              </figcaption>
            </figure>
            <figure className="overflow-hidden rounded-2xl border bg-card">
              <div className="grid min-h-36 place-items-center bg-accent-soft">
                <BrandMark size="size-14" />
              </div>
              <figcaption className="border-t px-4 py-3 text-sm font-medium">
                Mark on mint
              </figcaption>
            </figure>
            <figure className="overflow-hidden rounded-2xl border bg-foreground">
              <div className="grid min-h-36 place-items-center">
                <BrandMark
                  size="size-14"
                  className="bg-background text-foreground"
                />
              </div>
              <figcaption className="border-t border-background/15 px-4 py-3 text-sm font-medium text-background">
                Reversed on deep forest
              </figcaption>
            </figure>
          </div>
        </section>

        <section aria-labelledby="brand-colors">
          <h2 id="brand-colors" className="font-display text-3xl font-medium tracking-tight">
            Colour palette
          </h2>
          <p className="mt-2 max-w-xl text-muted-foreground">
            Cream paper, deep forest ink, emerald for the active signal. Ember
            sits in reserve for warnings and secondary accents.
          </p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {palette.map(({ name, token, value, use }) => (
              <li key={token} className="overflow-hidden rounded-2xl border bg-card">
                <div
                  aria-hidden
                  className="h-24 border-b"
                  style={{ backgroundColor: `hsl(${value})` }}
                />
                <div className="space-y-1 p-4">
                  <h3 className="font-display text-lg font-medium tracking-tight">{name}</h3>
                  <code className="block text-xs text-muted-foreground">{token}</code>
                  <code className="block text-xs text-muted-foreground">hsl({value})</code>
                  <p className="pt-1 text-sm">{use}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid gap-4 lg:grid-cols-2">
          <section
            aria-labelledby="brand-type"
            className="rounded-2xl border bg-card p-5 sm:p-7"
          >
            <h2
              id="brand-type"
              className="font-display text-3xl font-medium tracking-tight"
            >
              Typography
            </h2>
            <p className="mt-2 text-muted-foreground">
              <strong>Fraunces</strong> for display — a warm, variable serif
              with character. <strong>Plus Jakarta Sans</strong> for interface
              copy. <strong>JetBrains Mono</strong> for timestamps and codes.
            </p>
            <div className="mt-6 space-y-5 border-t pt-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                  Display · Fraunces
                </p>
                <p className="mt-1 headline-display text-4xl sm:text-5xl">
                  Find a <span className="accent-italic">lost</span> item
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                  Body · Plus Jakarta Sans
                </p>
                <p className="mt-1 text-base leading-relaxed">
                  Describe what you lost and where you last saw it. We'll ping
                  you the moment someone hands in a match.
                </p>
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                  Caption · JetBrains Mono
                </p>
                <p className="mt-1 font-mono text-sm">
                  RP-7F21 · last seen near the library
                </p>
              </div>
            </div>
          </section>
          <section
            aria-labelledby="brand-ui"
            className="rounded-2xl border bg-card p-5 sm:p-7"
          >
            <h2
              id="brand-ui"
              className="font-display text-3xl font-medium tracking-tight"
            >
              Interface
            </h2>
            <p className="mt-2 text-muted-foreground">
              Buttons lead with verbs. Badges stay text-first so a scanning
              student can read them at a glance.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 border-t pt-5">
              <Button asChild>
                <Link href="/search">
                  <Search /> Search items
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/report/found">Report a found item</Link>
              </Button>
            </div>
            <div
              className="mt-4 flex flex-wrap items-center gap-2"
              aria-label="Example report statuses"
            >
              <ReportStatusBadge status="ACTIVE" />
              <ReportStatusBadge status="RETURNED" />
              <ReportStatusBadge status="CLOSED" />
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
