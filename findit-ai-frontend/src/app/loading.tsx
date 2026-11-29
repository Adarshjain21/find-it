import { Skeleton } from '@/components/ui/skeleton';

/**
 * Global root-level fallback. Shown the instant a Link is clicked, before the
 * new route segment has compiled or its RSC payload has arrived. Anything
 * more specific in a nested segment (e.g. (app)/loading or (app)/search/loading)
 * takes precedence over this.
 */
export default function RootLoading() {
  return (
    <div className="container space-y-6 py-10">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-5 w-80" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    </div>
  );
}
