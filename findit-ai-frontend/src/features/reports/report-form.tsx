'use client';
import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { taxonomyApi } from '@/features/api/taxonomy';
import { reportsApi } from '@/features/api/reports';
import { aiApi } from '@/features/api/ai';
import { useAuthStore } from '@/lib/auth-store';
import { toast } from '@/components/ui/toaster';
import { Loader2, Sparkles, Image as ImageIcon, X } from 'lucide-react';
import type { Category, ExtractedFields, Language } from '@/types/api';

type Kind = 'lost' | 'found';

const makeSchema = (kind: Kind) =>
  z.object({
    collegeId: z.string().uuid('Choose a college.'),
    title: z.string().min(2, 'Enter a title.').max(120),
    description: z.string().min(10, 'Describe the item in a sentence or two.').max(2000),
    categoryId: z.string().uuid().optional().or(z.literal('')),
    brand: z.string().max(80).optional().or(z.literal('')),
    model: z.string().max(80).optional().or(z.literal('')),
    color: z.string().max(60).optional().or(z.literal('')),
    locationId: z.string().uuid().optional().or(z.literal('')),
    at: z.string().min(10, kind === 'lost' ? 'When was it lost?' : 'When was it found?'),
    approximateTime: z.string().max(40).optional().or(z.literal('')),
    language: z.enum(['en', 'hi']).default('en'),
  });

type FormValues = z.infer<ReturnType<typeof makeSchema>>;

function flattenCategories(cats: Category[] | undefined, depth = 0, out: { id: string; label: string }[] = []) {
  for (const c of cats ?? []) {
    out.push({ id: c.id, label: `${'— '.repeat(depth)}${c.name}` });
    if (c.children) flattenCategories(c.children, depth + 1, out);
  }
  return out;
}

export function ReportForm({ kind }: { kind: Kind }) {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [images, setImages] = React.useState<File[]>([]);
  const [extracted, setExtracted] = React.useState<ExtractedFields | null>(null);

  const schema = React.useMemo(() => makeSchema(kind), [kind]);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      collegeId: user?.collegeId ?? '',
      title: '',
      description: '',
      categoryId: '',
      brand: '',
      model: '',
      color: '',
      locationId: '',
      at: new Date().toISOString().slice(0, 16),
      approximateTime: '',
      language: 'en',
    },
  });

  const colleges = useQuery({ queryKey: ['colleges'], queryFn: taxonomyApi.colleges });
  const categoryTree = useQuery({ queryKey: ['categories'], queryFn: taxonomyApi.categories });
  const collegeId = watch('collegeId');
  const locations = useQuery({
    queryKey: ['locations', collegeId],
    queryFn: () => taxonomyApi.locations(collegeId),
    enabled: !!collegeId,
  });

  const description = watch('description');

  const extract = useMutation({
    mutationFn: (text: string) =>
      aiApi.extractDetails({
        text,
        language: 'auto',
        referenceTimestamp: new Date().toISOString(),
      }),
    onSuccess: (res) => {
      setExtracted(res.degraded ? null : res.extracted);
      if (res.degraded) {
        suggestCategoryFromTitle();
        return;
      }
      if (res.extracted.brand) setValue('brand', res.extracted.brand);
      if (res.extracted.model) setValue('model', res.extracted.model);
      if (res.extracted.color) setValue('color', res.extracted.color);
      if (res.extracted.language) setValue('language', res.extracted.language);
      // Match category slug → id (if the tree is already loaded).
      if (res.extracted.category && categoryTree.data) {
        const bySlug = findCategoryBySlug(categoryTree.data, res.extracted.category);
        if (bySlug) setValue('categoryId', bySlug.id);
      }
    },
    onError: () => suggestCategoryFromTitle(),
  });

  function suggestCategoryFromTitle() {
    if (watch('categoryId') || !categoryTree.data) return;
    const category = findCategoryBySlug(categoryTree.data, watch('title'));
    if (category) setValue('categoryId', category.id);
  }

  const submitReport = useMutation({
    mutationFn: async (v: FormValues) => {
      const atISO = new Date(v.at).toISOString();
      const common = {
        collegeId: v.collegeId,
        title: v.title,
        description: v.description,
        categoryId: v.categoryId || undefined,
        brand: v.brand || undefined,
        model: v.model || undefined,
        color: v.color || undefined,
        approximateTime: v.approximateTime || undefined,
        language: v.language as Language,
      };
      const created = kind === 'lost'
        ? await reportsApi.createLost({ ...common, lastSeenLocationId: v.locationId || undefined, lostAt: atISO })
        : await reportsApi.createFound({ ...common, foundLocationId: v.locationId || undefined, foundAt: atISO });

      // Upload images in parallel.
      await Promise.all(
        images.map(async (file) => {
          const form = new FormData();
          form.append('file', file);
          const qs = kind === 'lost' ? `lostReportId=${created.id}` : `foundReportId=${created.id}`;
          const res = await fetch(
            `${(process.env.NEXT_PUBLIC_API_URL ?? '/api/v1').replace(/\/+$/, '')}/item-images/upload?${qs}`,
            {
              method: 'POST',
              body: form,
              headers: {
                authorization: `Bearer ${useAuthStore.getState().tokens?.accessToken ?? ''}`,
              },
            },
          );
          if (!res.ok) throw new Error(`Image upload failed: ${res.status}`);
        }),
      );
      return created;
    },
    onSuccess: (created) => {
      toast({ title: 'Report submitted', description: 'We are already looking for matches.' });
      router.push(`/reports/${kind}/${created.id}`);
    },
    onError: (err: Error) =>
      toast({ variant: 'destructive', title: 'Submit failed', description: err.message }),
  });

  const flatCategories = flattenCategories(categoryTree.data);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <header>
        <h1 className="text-3xl font-semibold sm:text-4xl">{kind === 'lost' ? 'Report a lost item' : 'Report a found item'}</h1>
        <p className="mt-2 text-muted-foreground">
          {kind === 'lost' ? 'Add details that could help someone recognize and return your item.' : 'Describe what you found so its owner can recognize it.'}
        </p>
      </header>
    <Card>
      <CardHeader>
        <CardTitle>Item details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit((v) => submitReport.mutate(v))} className="space-y-6" noValidate>
          <fieldset className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 space-y-2">
              <Label htmlFor="title">Item name</Label>
              <Input id="title" placeholder="e.g. Black Samsung Galaxy phone" {...register('title')} />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>

            <div className="sm:col-span-2 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="description">Description</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!description || description.length < 10 || extract.isPending}
                  onClick={() => {
                    setExtracted(null);
                    const title = watch('title')?.trim().slice(0, 120);
                    const text = title ? `Item name: ${title}\nDescription: ${description}` : description;
                    extract.mutate(text.slice(0, 4000));
                  }}
                >
                  {extract.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  Suggest details
                </Button>
              </div>
              <Textarea
                id="description"
                rows={4}
                placeholder={
                  kind === 'lost'
                    ? 'e.g. I lost my black Samsung phone near the cafeteria yesterday afternoon.'
                    : 'e.g. Found a brown leather wallet near admin reception.'
                }
                {...register('description')}
              />
              {errors.description && <p className="text-xs text-destructive">{errors.description.message}</p>}
              {extract.isError || extract.data?.degraded ? (
                <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                  AI suggestions are temporarily unavailable. Review the details and submit when ready.
                </p>
              ) : null}
              {extracted ? <ExtractedBanner extracted={extracted} /> : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-college">College</Label>
              <Select value={watch('collegeId')} onValueChange={(v) => setValue('collegeId', v)}>
                <SelectTrigger id="report-college">
                  <SelectValue placeholder="Choose a college" />
                </SelectTrigger>
                <SelectContent>
                  {(colleges.data ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.collegeId && <p className="text-xs text-destructive">{errors.collegeId.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="report-category">Category (optional)</Label>
              <Select value={watch('categoryId') ?? ''} onValueChange={(v) => setValue('categoryId', v)}>
                <SelectTrigger id="report-category">
                  <SelectValue placeholder={categoryTree.isPending ? 'Loading…' : 'Choose a category'} />
                </SelectTrigger>
                <SelectContent>
                  {flatCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="brand">Brand (optional)</Label>
              <Input id="brand" {...register('brand')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="model">Model (optional)</Label>
              <Input id="model" {...register('model')} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="color">Color (optional)</Label>
              <Input id="color" {...register('color')} />
            </div>
          </fieldset>

          <fieldset className="grid gap-4 border-t pt-4 sm:grid-cols-2">
            <legend className="pr-3 text-base font-semibold">Where and when</legend>
            <div className="space-y-2">
              <Label htmlFor="report-location">{kind === 'lost' ? 'Last seen location' : 'Found location'} (optional)</Label>
              <Select
                value={watch('locationId') ?? ''}
                onValueChange={(v) => setValue('locationId', v)}
                disabled={!collegeId}
              >
                <SelectTrigger id="report-location">
                  <SelectValue placeholder={locations.isPending ? 'Loading…' : 'Choose a location'} />
                </SelectTrigger>
                <SelectContent>
                  {(locations.data ?? []).map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="at">{kind === 'lost' ? 'Lost at' : 'Found at'}</Label>
              <Input id="at" type="datetime-local" {...register('at')} />
              {errors.at && <p className="text-xs text-destructive">{errors.at.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="approximateTime">Approximate time (optional)</Label>
              <Input id="approximateTime" placeholder="morning / around 4 pm" {...register('approximateTime')} />
            </div>
          </fieldset>

          <ImagePicker files={images} onChange={setImages} />

          <div className="flex flex-col items-start gap-3 border-t pt-5">
            <p className="text-sm text-muted-foreground">Keep serial numbers and personal details out of the report. You can share proof of ownership privately in a claim.</p>
            <Button type="submit" disabled={submitReport.isPending || isSubmitting}>
              {submitReport.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Submit {kind} report
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
    </div>
  );
}

function findCategoryBySlug(cats: Category[], slug: string): Category | null {
  const normalized = slug.trim().toLowerCase().replace(/[\s_]+/g, '-');
  const lower = ['bag', 'backpack', 'backpacks'].includes(normalized) ? 'bags' : normalized;
  for (const c of cats) {
    if (c.slug === lower) return c;
    if (c.children) {
      const found = findCategoryBySlug(c.children, slug);
      if (found) return found;
    }
  }
  return null;
}

function ExtractedBanner({ extracted }: { extracted: ExtractedFields }) {
  const fields: [string, string | null | undefined][] = [
    ['category', extracted.category],
    ['brand', extracted.brand],
    ['model', extracted.model],
    ['color', extracted.color],
    ['location', extracted.location],
    ['date', extracted.date_iso],
    ['time', extracted.time_period],
  ];
  const visible = fields.filter(([, v]) => v);
  if (visible.length === 0) return null;
  return (
    <div className="rounded-md border bg-accent/5 p-3 text-sm">
      <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-accent">
        <Sparkles className="h-3.5 w-3.5" />
        AI extracted — edit anything that's off
      </div>
      <div className="flex flex-wrap gap-2">
        {visible.map(([k, v]) => (
          <Badge key={k} variant="secondary">
            {k}: {v}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function ImagePicker({ files, onChange }: { files: File[]; onChange: (f: File[]) => void }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <div className="space-y-2">
      <Label>Images (optional, up to 5)</Label>
      <div className="flex flex-wrap items-start gap-3">
        {files.map((f, i) => (
          <div key={`${f.name}-${i}`} className="relative">
            <img
              src={URL.createObjectURL(f)}
              alt=""
              className="h-20 w-20 rounded-md object-cover"
              onLoad={(e) => URL.revokeObjectURL((e.target as HTMLImageElement).src)}
            />
            <button
              type="button"
              className="absolute -right-1 -top-1 rounded-full bg-background p-0.5 text-foreground shadow"
              onClick={() => onChange(files.filter((_, j) => j !== i))}
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {files.length < 5 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex h-20 w-20 flex-col items-center justify-center rounded-md border border-dashed text-xs text-muted-foreground hover:bg-accent/5"
          >
            <ImageIcon className="h-5 w-5" />
            Add
          </button>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="hidden"
          onChange={(e) => {
            const picked = Array.from(e.target.files ?? []).slice(0, 5 - files.length);
            onChange([...files, ...picked]);
            e.target.value = '';
          }}
        />
      </div>
    </div>
  );
}
