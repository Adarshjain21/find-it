import { Skeleton } from '@/components/ui/skeleton';

/**
 * Shared skeleton shapes for route-level loading.tsx files.
 *
 * App Router `loading.tsx` renders the moment a <Link> is clicked, before the
 * new segment's RSC payload or client bundle has arrived. Each shape mirrors
 * the real page layout so the swap is visually smooth instead of jumpy.
 */

function Header({ titleWidth = 'w-56', subWidth = 'w-80' }: { titleWidth?: string; subWidth?: string }) {
  return (
    <div className="space-y-2">
      <Skeleton className={`h-9 ${titleWidth}`} />
      <Skeleton className={`h-5 ${subWidth} max-w-full`} />
    </div>
  );
}

function CardRow() {
  return (
    <div className="flex gap-3 rounded-xl border border-border/70 bg-card p-3">
      <Skeleton className="h-24 w-24 rounded-lg" />
      <div className="flex-1 space-y-2 pt-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

/** Generic list of card-rows — reports, claims, matches. */
export function ListShape({ count = 5 }: { count?: number }) {
  return (
    <div className="container max-w-5xl space-y-6 py-8 md:py-10">
      <Header />
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: count }).map((_, i) => (
          <CardRow key={i} />
        ))}
      </div>
    </div>
  );
}

/** Vertical feed — notifications, activity log. */
export function FeedShape({ count = 6 }: { count?: number }) {
  return (
    <div className="container max-w-3xl space-y-6 py-8 md:py-10">
      <Header titleWidth="w-48" subWidth="w-72" />
      <div className="rounded-2xl border border-border/70 bg-card">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="flex items-start gap-3 border-b border-border/60 p-4 last:border-b-0"
          >
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Report / claim detail — hero image + body + sidebar. */
export function DetailShape() {
  return (
    <div className="container max-w-5xl space-y-6 py-8 md:py-10">
      <div className="space-y-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-80 max-w-full" />
      </div>
      <div className="grid gap-5 md:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Skeleton className="aspect-[4/3] w-full rounded-2xl" />
          <div className="space-y-2 rounded-2xl border border-border/70 bg-card p-5">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="space-y-4">
          <div className="space-y-3 rounded-2xl border border-border/70 bg-card p-5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-4/5" />
            <Skeleton className="h-10 w-full rounded-md" />
          </div>
          <div className="space-y-2 rounded-2xl border border-border/70 bg-card p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-3 w-5/6" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Form page — report lost/found, claim new, profile. */
export function FormShape({ fieldCount = 5 }: { fieldCount?: number }) {
  return (
    <div className="container max-w-2xl space-y-6 py-8 md:py-10">
      <Header titleWidth="w-64" />
      <div className="space-y-5 rounded-2xl border border-border/70 bg-card p-5 md:p-7">
        {Array.from({ length: fieldCount }).map((_, i) => (
          <div key={i} className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className={`h-10 w-full rounded-md ${i === 1 ? 'h-24' : ''}`} />
          </div>
        ))}
        <div className="flex justify-end gap-2 pt-2">
          <Skeleton className="h-10 w-24 rounded-md" />
          <Skeleton className="h-10 w-32 rounded-md" />
        </div>
      </div>
    </div>
  );
}

/** Dashboard — welcome header, hero search card, two secondary tiles, two activity panels. */
export function DashboardShape() {
  return (
    <div className="container space-y-6 py-8 md:py-10">
      <div className="space-y-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-72" />
      </div>
      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    </div>
  );
}
