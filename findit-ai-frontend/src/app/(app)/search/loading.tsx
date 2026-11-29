import { Skeleton } from '@/components/ui/skeleton';

/** Search-shaped skeleton: header, search bar, filter row, result cards. */
export default function SearchLoading() {
  return (
    <div className="container max-w-5xl space-y-6 py-8 md:py-10">
      <div className="space-y-2">
        <Skeleton className="h-9 w-52" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border/70 bg-card">
        <Skeleton className="h-16 w-full rounded-none" />
        <div className="grid gap-3 p-4 sm:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-10 w-full rounded-md" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex gap-3 rounded-xl border border-border/70 bg-card p-3">
            <Skeleton className="h-24 w-24 rounded-lg" />
            <div className="flex-1 space-y-2 pt-1">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-full" />
              <Skeleton className="h-3 w-5/6" />
              <Skeleton className="h-3 w-24" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
