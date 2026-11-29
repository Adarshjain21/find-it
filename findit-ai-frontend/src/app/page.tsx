import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BrandMark } from '@/components/shared/brand-mark';
import { ArrowRight, MapPin, Clock, Camera, Languages, Sparkles, ShieldCheck } from 'lucide-react';

const STEPS = [
  {
    title: 'Describe it like a friend',
    body:
      'No dropdowns. No categories to guess. A sentence is enough — we pull out the brand, colour, location, and time for you.',
    scene: '"Lost my blue Milton bottle near the cafeteria yesterday around 3pm."',
  },
  {
    title: 'We watch the other side',
    body:
      'Every found report filed by anyone on college is checked against yours — by meaning, by image, by place, by time. You don\'t refresh the page.',
    scene: 'Vipin just filed: "Blue bottle, Library L2, found ~ 4pm Tuesday."',
  },
  {
    title: 'You prove it. Admin verifies.',
    body:
      'When a match looks right, send private evidence — a receipt, a serial, a photo only the owner would have. Admin confirms and arranges handover.',
    scene: '"This is mine" → private evidence → admin approves → pick up at security.',
  },
];

const TRUSTED = [
  { label: 'BGE-M3', detail: 'multilingual embeddings' },
  { label: 'CLIP ViT-B/32', detail: 'image understanding' },
  { label: 'BGE-reranker', detail: 'cross-encoder rerank' },
  { label: 'Qwen 2.5', detail: 'attribute extraction' },
  { label: 'pgvector', detail: 'HNSW retrieval' },
  { label: 'PostGIS', detail: 'geospatial scoring' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <PublicNav />
      <main>
        {/* Hero — tells a story */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-hero" aria-hidden />
          <div className="absolute inset-0 -z-10 bg-pattern opacity-60" aria-hidden />
          <div className="container relative grid gap-14 py-20 md:grid-cols-[1.05fr_1fr] md:items-center md:py-28">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                </span>
                A pair of AirPods just made it home. 4 minutes ago.
              </div>

              <h1 className="mt-7 font-display text-[2.75rem] leading-[1.02] text-foreground md:text-[4.75rem]">
                Someone<br />
                picked it <span className="italic text-accent">up</span>.<br />
                We&rsquo;ll help you <span className="italic">find them</span>.
              </h1>

              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground">
                FindIt reads your description the way a friend would, then checks
                every lost report on college against every found one — in the
                background — so you can get on with your day.
              </p>

              <div className="mt-9 flex flex-wrap gap-3">
                <Button asChild size="xl">
                  <Link href="/report/lost">
                    I lost something
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline">
                  <Link href="/report/found">I found something</Link>
                </Button>
              </div>

              <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>Free for students</span>
                <span className="h-1 w-1 rounded-full bg-border" />
                <span>English + <span className="font-display text-sm italic">हिन्दी</span></span>
                <span className="h-1 w-1 rounded-full bg-border" />
                <span>No app to install</span>
              </p>
            </div>

            <MatchPreview />
          </div>
        </section>

        {/* How it works — scene-driven, editorial */}
        <section className="container py-24">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
              — How it works
            </span>
            <h2 className="mt-4 font-display text-4xl leading-[1.05] md:text-5xl">
              Three steps between you <br className="hidden md:block" />
              and <span className="italic">your stuff</span>.
            </h2>
          </div>

          <ol className="mt-14 grid gap-10 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-5xl leading-none text-accent">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="h-px flex-1 bg-border" />
                </div>
                <h3 className="mt-5 font-display text-2xl">{s.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {s.body}
                </p>
                <p className="mt-5 border-l-2 border-accent/70 bg-accent-soft/40 px-4 py-3 font-display text-base italic leading-snug text-foreground/80">
                  {s.scene}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* The models behind the match */}
        <section className="border-y border-border/70 bg-muted/30">
          <div className="container py-16">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
                  — Under the hood
                </span>
                <h2 className="mt-4 font-display text-3xl leading-[1.1] md:text-4xl">
                  Real ML. Not a keyword search in a <span className="italic">hoodie</span>.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                Extraction, embedding, hybrid retrieval, cross-encoder rerank, six-factor
                composite scoring — and a fallback at every stage so nothing goes dark.
              </p>
            </div>
            <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
              {TRUSTED.map((t) => (
                <li
                  key={t.label}
                  className="rounded-lg border border-border/70 bg-card px-3 py-3 shadow-elev-sm"
                >
                  <div className="font-mono text-xs font-semibold tracking-tight text-foreground">
                    {t.label}
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{t.detail}</div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Four plain-spoken promises */}
        <section className="container py-24">
          <div className="grid gap-10 md:grid-cols-2">
            <Promise
              icon={<Camera className="h-5 w-5" />}
              title="Describe it, or show it."
              body="Type a sentence, drop a photo, or both. CLIP finds visually similar items even when the words don't quite match."
            />
            <Promise
              icon={<Languages className="h-5 w-5" />}
              title="English and Hindi, side by side."
              body="A Hindi description matches an English report filed on the other side of college. BGE-M3 handles both in the same vector space."
            />
            <Promise
              icon={<MapPin className="h-5 w-5" />}
              title="Nearby wins."
              body="PostGIS geo-distance pulls the right building to the top. Something found on L2 outranks something found across college."
            />
            <Promise
              icon={<ShieldCheck className="h-5 w-5" />}
              title="Private evidence."
              body="Your proof of ownership is never public — it's streamed behind auth, seen only by admins, used only to verify the handover."
            />
          </div>
        </section>

        {/* Closing CTA */}
        <section className="container pb-24">
          <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-foreground p-10 text-background md:p-16">
            <div
              className="absolute inset-0 -z-10 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 20% 20%, hsl(var(--accent)) 0, transparent 40%), radial-gradient(circle at 80% 80%, hsl(var(--accent-2)) 0, transparent 40%)",
              }}
              aria-hidden
            />
            <div className="relative z-10 flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <BrandMark
                  size="h-10 w-10"
                  className="bg-background text-foreground ring-background/30"
                />
                <h2 className="mt-6 font-display text-4xl leading-[1.05] md:text-5xl">
                  Hopefully you <span className="italic">never</span> need us.<br />
                  When you do, we&rsquo;ll be ready.
                </h2>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row md:flex-col lg:flex-row">
                <Button asChild size="xl" className="bg-accent text-accent-foreground hover:bg-accent/90">
                  <Link href="/register">
                    Create an account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="xl"
                  variant="outline"
                  className="border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
                >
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

function Promise({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="flex gap-5">
      <div className="mt-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
        {icon}
      </div>
      <div>
        <h3 className="font-display text-2xl leading-tight">{title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

/**
 * MatchPreview — a static illustration of a lost report finding a found one.
 * Designed to feel like a tangible missing-poster card, not a UI screenshot.
 */
function MatchPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" aria-hidden />

      {/* LOST card */}
      <div className="relative rotate-[-1.2deg] rounded-xl border border-border/70 bg-card p-5 shadow-elev-md ring-subtle">
        <div className="flex items-center justify-between">
          <Badge variant="destructive" className="rounded-sm px-1.5 py-0 font-mono text-[10px] tracking-widest">
            LOST
          </Badge>
          <span className="font-mono text-[10px] text-muted-foreground">#RP-41A2</span>
        </div>
        <div className="mt-3 flex items-start gap-3">
          <div className="h-14 w-14 shrink-0 rounded-md bg-accent-soft ring-1 ring-accent/30" />
          <div className="min-w-0">
            <div className="font-display text-xl leading-tight">Blue Milton bottle</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              &ldquo;Lost it by the cafeteria yesterday around 3&nbsp;pm. Has a dent near the cap.&rdquo;
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            Cafeteria
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Tue · 3:00&nbsp;pm
          </span>
          <span className="inline-flex items-center gap-1">
            Rahul
          </span>
        </div>
      </div>

      {/* Connector */}
      <div className="relative z-10 my-2 flex items-center justify-center gap-2">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-accent/40" />
        <span className="flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 font-mono text-[10px] font-semibold text-accent-foreground shadow-elev-sm">
          <Sparkles className="h-3 w-3" />
          match · 0.89
        </span>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-accent/40" />
      </div>

      {/* FOUND card */}
      <div className="relative rotate-[1.1deg] rounded-xl border border-border/70 bg-card p-5 shadow-elev-md ring-subtle">
        <div className="flex items-center justify-between">
          <Badge variant="success" className="rounded-sm px-1.5 py-0 font-mono text-[10px] tracking-widest">
            FOUND
          </Badge>
          <span className="font-mono text-[10px] text-muted-foreground">#RP-41C8</span>
        </div>
        <div className="mt-3 flex items-start gap-3">
          <div className="h-14 w-14 shrink-0 rounded-md bg-accent-2/15 ring-1 ring-accent-2/30" />
          <div className="min-w-0">
            <div className="font-display text-xl leading-tight">Blue bottle, Library L2</div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              &ldquo;Picked up a blue bottle near the study tables. Left it at the issue counter.&rdquo;
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            Library L2
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Tue · 4:02&nbsp;pm
          </span>
          <span>Vipin</span>
        </div>

        {/* Factor breakdown */}
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-border/70 pt-3 font-mono text-[10px]">
          {[
            ['image', 91],
            ['description', 74],
            ['location', 88],
            ['time', 96],
          ].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between">
              <span className="text-muted-foreground">{k}</span>
              <span className="font-semibold text-foreground">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
