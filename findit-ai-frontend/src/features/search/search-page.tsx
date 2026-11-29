'use client';
import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ImageThumb } from '@/components/shared/image-thumb';
import { EmptyState } from '@/components/ui/empty-state';
import { ErrorState } from '@/components/ui/error-state';
import { Skeleton } from '@/components/ui/skeleton';
import { aiApi } from '@/features/api/ai';
import { taxonomyApi } from '@/features/api/taxonomy';
import { scoreTier, timeAgo, formatScore } from '@/lib/format';
import { useAuthStore } from '@/lib/auth-store';
import type { ExtractedFields, ReportKind, SearchResultItem } from '@/types/api';
import { Loader2, Search, Sparkles, Upload, X, ImagePlus, Clock, MapPin, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

const SUGGESTIONS = [
  'I lost my black Samsung phone near the cafeteria yesterday.',
  'Silver iPhone in the library.',
  'Found a brown leather wallet at admin reception.',
  'मैंने प्रशासन भवन में भूरा बटुआ खो दिया।',
];

const HISTORY_KEY = 'findit-search-history';
const ANY_FILTER = 'any';

function getHistory(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}
function setHistory(items: string[]) {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 10)));
  } catch {
    /* ignore quota errors */
  }
}

export function SearchPage() {
  const user = useAuthStore((s) => s.user);
  const params = useSearchParams();
  const requestedSide = params.get('side');
  const requestedQuery = (params.get('q') ?? '').trim().slice(0, 4000);
  const [query, setQuery] = React.useState(requestedQuery);
  const lastRequestedQuery = React.useRef('');
  const [side, setSide] = React.useState<ReportKind>(requestedSide === 'LOST' ? 'LOST' : 'FOUND');
  const [mode, setMode] = React.useState<'hybrid' | 'semantic' | 'keyword'>('hybrid');
  const [collegeId, setCollegeId] = React.useState(user?.collegeId ?? ANY_FILTER);
  const [categoryId, setCategoryId] = React.useState(ANY_FILTER);
  const [history, setHistoryState] = React.useState<string[]>([]);
  const [imageFile, setImageFile] = React.useState<File | null>(null);
  const [imagePreview, setImagePreview] = React.useState<string | null>(null);
  const imageInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => setHistoryState(getHistory()), []);
  React.useEffect(() => {
    if (!imageFile) {
      setImagePreview(null);
      return;
    }
    const url = URL.createObjectURL(imageFile);
    setImagePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const colleges = useQuery({ queryKey: ['colleges'], queryFn: taxonomyApi.colleges });
  const categoryTree = useQuery({ queryKey: ['categories'], queryFn: taxonomyApi.categories });

  const searchMut = useMutation({
    mutationFn: (submitted: string) =>
      aiApi.search({
        query: submitted,
        side,
        mode,
        collegeId: collegeId === ANY_FILTER ? undefined : collegeId,
        categoryId: categoryId === ANY_FILTER ? undefined : categoryId,
        limit: 20,
      }),
    onSuccess: (_, submitted) => {
      const next = [submitted, ...getHistory().filter((h) => h !== submitted)].slice(0, 10);
      setHistory(next);
      setHistoryState(next);
    },
  });

  const imageSearchMut = useMutation({
    mutationFn: async () => {
      if (!imageFile) throw new Error('No image');
      return aiApi.searchByImage(imageFile, { side, collegeId: collegeId === ANY_FILTER ? undefined : collegeId, limit: 20 });
    },
  });

  const submitTextSearch = searchMut.mutate;
  React.useEffect(() => {
    if (lastRequestedQuery.current === requestedQuery) return;
    lastRequestedQuery.current = requestedQuery;
    setQuery(requestedQuery);
    if (requestedQuery.length >= 2) submitTextSearch(requestedQuery);
  }, [requestedQuery, submitTextSearch]);

  function runText(q = query) {
    setQuery(q);
    if (q.trim().length < 2) return;
    searchMut.mutate(q.trim());
  }

  const extracted = searchMut.data?.extracted ?? null;
  const results = searchMut.data?.results ?? [];
  const degraded = searchMut.data?.degraded;

  return (
    <div className="container max-w-5xl space-y-6 py-8 md:py-10">
      <header>
        <h1 className="text-3xl font-semibold sm:text-4xl">Search items</h1>
        <p className="mt-2 max-w-xl text-muted-foreground">
          Try an item name, where you last saw it, or a photo.
        </p>
      </header>

      <Tabs defaultValue="text" className="space-y-5">
        <TabsList>
          <TabsTrigger value="text">
            <Search className="h-4 w-4" /> Description
          </TabsTrigger>
          <TabsTrigger value="image">
            <ImagePlus className="h-4 w-4" /> Photo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="text" className="space-y-5">
          <Card className="overflow-hidden">
            <CardContent className="p-0 sm:p-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runText();
                }}
                className="relative border-b border-border/70 bg-background focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring"
              >
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-5 text-muted-foreground">
                  <Search className="h-5 w-5" />
                </div>
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. I lost my black phone near the cafeteria yesterday"
                  className="h-16 border-0 bg-transparent pl-14 pr-32 text-base shadow-none focus-visible:ring-0"
                  aria-label="Describe the item"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <Button
                    type="submit"
                    variant="gradient"
                    size="lg"
                    disabled={searchMut.isPending || query.trim().length < 2}
                  >
                    {searchMut.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Search
                  </Button>
                </div>
              </form>

              <div className="grid gap-3 p-4 sm:grid-cols-4">
                <Filter label="Looking in">
                  <Select value={side} onValueChange={(v) => setSide(v as ReportKind)}>
                    <SelectTrigger aria-label="Looking in"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="FOUND">Found reports</SelectItem>
                      <SelectItem value="LOST">Lost reports</SelectItem>
                    </SelectContent>
                  </Select>
                </Filter>
                <Filter label="College">
                  <Select value={collegeId} onValueChange={setCollegeId}>
                    <SelectTrigger aria-label="College"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ANY_FILTER}>Any college</SelectItem>
                      {(colleges.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Filter>
                <Filter label="Category">
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger aria-label="Category"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={ANY_FILTER}>Any category</SelectItem>
                      {flattenCategoriesForSelect(categoryTree.data ?? []).map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Filter>
                <Filter label="Search method">
                  <Select value={mode} onValueChange={(v) => setMode(v as typeof mode)}>
                    <SelectTrigger aria-label="Search method"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="hybrid">Best match</SelectItem>
                      <SelectItem value="semantic">Similar descriptions</SelectItem>
                      <SelectItem value="keyword">Keywords</SelectItem>
                    </SelectContent>
                  </Select>
                </Filter>
              </div>

              <div className="space-y-2 border-t border-border/70 bg-muted/30 px-4 py-3">
                <ChipRow label="Try:" items={SUGGESTIONS} onPick={runText} />
                {history.length > 0 ? (
                  <ChipRow label="Recent:" items={history} onPick={runText} muted />
                ) : null}
              </div>
            </CardContent>
          </Card>

          {extracted ? <ExtractedFilters extracted={extracted} degraded={degraded} /> : null}

          <SearchResults
            loading={searchMut.isPending}
            error={searchMut.error as Error | null}
            results={results}
            emptyLabel={searchMut.isSuccess ? 'No matches found. Try another description or change the filters.' : 'Enter a description to see matching reports.'}
          />
        </TabsContent>

        <TabsContent value="image" className="space-y-5">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div className="flex flex-wrap items-center gap-4">
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(e) => setImageFile(e.target.files?.[0] ?? null)}
                />
                {imagePreview ? (
                  <div className="relative">
                    <img
                      src={imagePreview}
                      alt="Chosen"
                      className="h-28 w-28 rounded-xl border border-border object-cover shadow-elev-sm"
                    />
                    <button
                      className="absolute -right-2 -top-2 rounded-full border border-border bg-background p-1 shadow-elev-sm transition-colors hover:bg-destructive hover:text-destructive-foreground"
                      onClick={() => {
                        setImageFile(null);
                        if (imageInputRef.current) imageInputRef.current.value = '';
                        imageSearchMut.reset();
                      }}
                      type="button"
                      aria-label="Remove image"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex h-28 w-28 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border text-xs font-medium text-muted-foreground transition-colors hover:border-accent/50 hover:bg-accent-soft hover:text-accent"
                  >
                    <Upload className="h-5 w-5" />
                    Choose image
                  </button>
                )}
                <div className="flex-1">
                  <Button
                    size="lg"
                    variant="gradient"
                    disabled={!imageFile || imageSearchMut.isPending}
                    onClick={() => imageSearchMut.mutate()}
                  >
                    {imageSearchMut.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    Search by image
                  </Button>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Use a clear photo of the item. JPG, PNG and WebP are supported.
                  </p>
                </div>
              </div>
              <Filter label="Looking in">
                <Select value={side} onValueChange={(v) => setSide(v as ReportKind)}>
                  <SelectTrigger aria-label="Look for photos in"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FOUND">Found reports</SelectItem>
                    <SelectItem value="LOST">Lost reports</SelectItem>
                  </SelectContent>
                </Select>
              </Filter>
            </CardContent>
          </Card>

          <SearchResults
            loading={imageSearchMut.isPending}
            error={imageSearchMut.error as Error | null}
            results={imageSearchMut.data ?? []}
            emptyLabel={imageSearchMut.isSuccess ? 'No similar items found. Try a different photo.' : 'Choose a photo and run a search.'}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Filter({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-muted-foreground">
        {label}
      </Label>
      {children}
    </div>
  );
}

function ChipRow({
  label,
  items,
  onPick,
  muted = false,
}: {
  label: string;
  items: string[];
  onPick: (s: string) => void;
  muted?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className={cn('font-medium text-muted-foreground', muted && 'text-muted-foreground/70')}>
        {label}
      </span>
      {items.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => onPick(s)}
          className="truncate rounded-full border border-border/70 bg-background px-3 py-1 text-xs text-foreground/80 transition-colors hover:border-accent/40 hover:bg-accent-soft hover:text-accent max-w-[20rem]"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

function ExtractedFilters({ extracted, degraded }: { extracted: ExtractedFields; degraded?: boolean }) {
  const fields: [string, string | null | undefined][] = [
    ['intent', extracted.intent],
    ['category', extracted.category],
    ['brand', extracted.brand],
    ['model', extracted.model],
    ['color', extracted.color],
    ['location', extracted.location],
    ['date', extracted.date_iso],
    ['time', extracted.time_period],
  ];
  const visible = fields.filter(([, v]) => v && v !== 'unknown');
  if (visible.length === 0 && !degraded) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border/70 bg-accent-soft/50 p-3 text-sm">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent">
        <Sparkles className="h-3.5 w-3.5" />
        AI understood
      </span>
      {visible.map(([k, v]) => (
        <Badge key={k} variant="soft" className="rounded-md">
          <span className="font-mono text-[10px] text-muted-foreground">{k}</span>
          {v}
        </Badge>
      ))}
      {degraded ? (
        <Badge variant="warning">AI assist degraded — using keyword fallback</Badge>
      ) : null}
    </div>
  );
}

function SearchResults({
  loading,
  error,
  results,
  emptyLabel,
}: {
  loading: boolean;
  error: Error | null;
  results: SearchResultItem[];
  emptyLabel: string;
}) {
  if (loading)
    return (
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
    );
  if (error) return <ErrorState description={error.message} onRetry={() => window.location.reload()} />;
  if (results.length === 0)
    return <EmptyState icon={<Search className="h-6 w-6" />} title={emptyLabel} />;
  return (
    <>
      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>{results.length} result{results.length === 1 ? '' : 's'}</span>
        <span>Match suggestions are not proof of ownership.</span>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {results.map((r) => (
          <ResultCard key={r.reportId} r={r} />
        ))}
      </div>
    </>
  );
}

function ResultCard({ r }: { r: SearchResultItem }) {
  const normalized = r.score <= 1 ? r.score * 100 : r.score;
  const tier = scoreTier(normalized);
  return (
    <Link
      href={`/reports/${r.side.toLowerCase()}/${r.reportId}`}
      className="group relative flex gap-3 overflow-hidden rounded-xl border border-border/70 bg-card p-3 shadow-elev-sm transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-elev-md"
    >
      <ImageThumb imageId={r.imageIds[0]} className="h-24 w-24 shrink-0 rounded-lg" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate font-semibold tracking-tight">{r.title}</p>
          <ScoreChip score={normalized} tier={tier} />
        </div>
        <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-muted-foreground">
          {r.description}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {r.college.name}
            {r.location ? <span className="text-muted-foreground/70"> · {r.location.name}</span> : null}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {timeAgo(r.at)}
          </span>
          <Badge variant="outline" className="rounded-md py-0 text-[10px] font-normal">
            {r.retrieval}
          </Badge>
        </div>
      </div>
      <ChevronRight className="absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/50 opacity-0 transition-opacity group-hover:opacity-100" />
    </Link>
  );
}

function ScoreChip({ score, tier }: { score: number; tier: ReturnType<typeof scoreTier> }) {
  const variant =
    tier === 'strong' ? 'success' : tier === 'possible' ? 'info' : tier === 'weak' ? 'warning' : 'muted';
  return (
    <Badge variant={variant} className="shrink-0 rounded-md font-mono tabular-nums">
      {formatScore(score)}
    </Badge>
  );
}

function flattenCategoriesForSelect(
  cats: { id: string; name: string; children?: unknown }[],
  depth = 0,
  out: { id: string; label: string }[] = [],
): { id: string; label: string }[] {
  for (const c of cats) {
    out.push({ id: c.id, label: `${'— '.repeat(depth)}${c.name}` });
    if (Array.isArray((c as { children?: unknown }).children)) {
      flattenCategoriesForSelect((c as { children: typeof cats }).children, depth + 1, out);
    }
  }
  return out;
}
