import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Brain,
  Globe2,
  ShieldCheck,
  Sparkles,
  Image as ImageIcon,
  MapPin,
  ArrowRight,
  Check,
} from 'lucide-react';

const FEATURES = [
  {
    icon: Brain,
    title: 'Natural-language search',
    description:
      'Describe what you lost the way you would to a friend. We handle category, color, location, and dates for you.',
  },
  {
    icon: ImageIcon,
    title: 'Image + visual search',
    description:
      'Upload a photo or describe how something looked — CLIP-powered retrieval finds visually similar items.',
  },
  {
    icon: MapPin,
    title: 'Campus-aware',
    description:
      'Geospatial matching keeps results relevant to your campus and surfaces nearby candidates first.',
  },
  {
    icon: Globe2,
    title: 'English + Hindi',
    description:
      'Multilingual embeddings via BGE-M3 so queries in either language match reports in the other.',
  },
  {
    icon: Sparkles,
    title: 'Explainable matches',
    description:
      'Every suggestion includes a plain-English rationale with factor-level scores you can review.',
  },
  {
    icon: ShieldCheck,
    title: 'Private claims',
    description:
      'Submit ownership evidence privately. Admins verify, and only the handover is recorded publicly.',
  },
];

const STEPS = [
  {
    n: '01',
    title: 'Report in plain English',
    body: 'Tell us what you lost or found in a sentence. We extract the structured details automatically.',
  },
  {
    n: '02',
    title: 'We match across the campus',
    body: 'Semantic text, image similarity, location proximity, and time windows all contribute to the score.',
  },
  {
    n: '03',
    title: 'Claim with evidence',
    body: 'Submit proof privately. An admin reviews, approves, and records the handover.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-hero">
          <div className="absolute inset-0 -z-0 bg-grid opacity-60" aria-hidden />
          <div className="container relative z-10 grid gap-12 py-20 md:grid-cols-[1.1fr_1fr] md:items-center md:py-28">
            <div>
              <Badge variant="soft" className="rounded-full px-3 py-1">
                <Sparkles className="h-3.5 w-3.5" />
                AI-native lost &amp; found, built for campus
              </Badge>
              <h1 className="mt-6 text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
                Find things,<br />
                <span className="text-gradient">not forms.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                FindIt AI combines semantic text search, image understanding, and
                geospatial matching so people recover lost items in seconds — not
                hours of scrolling generic lists.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild size="xl" variant="gradient">
                  <Link href="/register">
                    Get started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline">
                  <Link href="/search">Try the search</Link>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {['Free for students', 'No app install', 'English + हिन्दी'].map((t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-success" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            {/* Mock search panel */}
            <div className="relative">
              <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/20 via-transparent to-accent-2/20 blur-2xl" aria-hidden />
              <div className="rounded-2xl border border-border/80 bg-card/95 p-5 shadow-elev-lg ring-subtle backdrop-blur">
                <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                  <span className="brand-mark h-5 w-5 rounded-md text-[10px]">F</span>
                  Try asking
                </div>
                <div className="mt-4 space-y-2.5">
                  {[
                    'I lost my black Samsung phone near the cafeteria yesterday.',
                    'Silver iPhone, library 2nd floor.',
                    'मैंने प्रशासनिक भवन में अपना भूरा बटुआ खो दिया।',
                  ].map((q, i) => (
                    <div
                      key={q}
                      className="group flex items-start gap-3 rounded-lg border border-border/80 bg-background px-3.5 py-2.5 text-sm transition-colors hover:border-accent/40 hover:bg-accent-soft/40"
                    >
                      <span className="mt-0.5 text-[10px] font-mono text-muted-foreground">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="text-foreground/90">{q}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-lg border border-dashed border-border/80 bg-muted/40 p-3">
                  <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Extracted automatically
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      { k: 'category', v: 'mobile phone' },
                      { k: 'brand', v: 'Samsung' },
                      { k: 'color', v: 'black' },
                      { k: 'location', v: 'cafeteria' },
                      { k: 'date', v: 'yesterday' },
                    ].map((f) => (
                      <Badge key={f.k} variant="soft">
                        <span className="font-mono text-[10px] text-muted-foreground">{f.k}</span>
                        {f.v}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Logos / stack trust strip */}
        <section className="border-y border-border/70 bg-muted/40">
          <div className="container flex flex-wrap items-center justify-center gap-x-10 gap-y-4 py-8 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            <span>Powered by</span>
            <span>BGE-M3</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>CLIP ViT-B/32</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>Qwen 2.5</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>pgvector</span>
            <span className="h-1 w-1 rounded-full bg-border" />
            <span>PostGIS</span>
          </div>
        </section>

        {/* How it works */}
        <section className="container py-24">
          <div className="mx-auto max-w-2xl text-center">
            <Badge variant="soft">How it works</Badge>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
              Three steps between you and your stuff.
            </h2>
            <p className="mt-3 text-muted-foreground">
              No forms to fill out. No categories to pick. Describe it the way you'd text a friend.
            </p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div
                key={s.n}
                className="relative rounded-2xl border border-border/80 bg-card p-6 shadow-elev-sm ring-subtle"
              >
                <div className="text-sm font-mono font-semibold text-accent">{s.n}</div>
                <h3 className="mt-3 text-lg font-semibold tracking-tight">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Features */}
        <section className="border-t border-border/70 bg-muted/30">
          <div className="container py-24">
            <div className="mx-auto max-w-2xl text-center">
              <Badge variant="soft">Features</Badge>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
                Built on real ML, not keyword search.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Every query runs through an orchestrated AI pipeline — extraction, embedding,
                hybrid retrieval, cross-encoder reranking, and explainable scoring.
              </p>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => {
                const Icon = f.icon;
                return (
                  <div
                    key={f.title}
                    className="group rounded-2xl border border-border/80 bg-card p-6 shadow-elev-sm transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-elev-md"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-accent-soft text-accent transition-colors group-hover:bg-accent group-hover:text-accent-foreground">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-base font-semibold tracking-tight">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {f.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container py-24">
          <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-hero p-10 text-center md:p-16">
            <div className="absolute inset-0 -z-0 bg-grid opacity-50" aria-hidden />
            <div className="relative z-10 mx-auto max-w-2xl">
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
                Lose less time. Find more things.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Join your campus's smarter lost &amp; found. Free to use, takes 30 seconds to sign up.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="xl" variant="gradient">
                  <Link href="/register">
                    Create your account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline">
                  <Link href="/search">Just try the search</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
