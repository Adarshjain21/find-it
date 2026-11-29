'use client';
import * as React from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { claimsApi } from '@/features/api/claims';
import { reportsApi } from '@/features/api/reports';
import { useAuthStore } from '@/lib/auth-store';
import { formatDateTime } from '@/lib/format';
import type { LostReport } from '@/types/api';
import { toast } from '@/components/ui/toaster';
import { Loader2, ShieldCheck, Upload } from 'lucide-react';

const schema = z.object({
  rationale: z.string().min(10, 'Please describe why this is yours.').max(2000),
});

type FormValues = z.infer<typeof schema>;

export function ClaimForm() {
  const params = useSearchParams();
  const router = useRouter();
  const foundReportId = params.get('foundReportId');
  const suggestedLostReportId = params.get('lostReportId');
  const userId = useAuthStore((state) => state.user?.id);
  const [selectedLostReportId, setSelectedLostReportId] = React.useState<string>();

  const foundReport = useQuery({
    queryKey: ['found-report', foundReportId],
    queryFn: () => reportsApi.getFound(foundReportId!),
    enabled: !!foundReportId,
  });

  const collegeId = foundReport.data?.collegeId;
  const lostReports = useQuery({
    queryKey: ['claim-lost-reports', userId, collegeId],
    queryFn: async () => {
      const reports: LostReport[] = [];
      const take = 100;
      for (let skip = 0; ; skip += take) {
        const page = await reportsApi.listLost({ mine: 'true', status: 'ACTIVE', collegeId, skip, take });
        reports.push(...page.items);
        if (page.items.length < take || reports.length >= page.total) return reports;
      }
    },
    enabled: !!userId && !!collegeId,
  });
  const lostReportId = selectedLostReportId ??
    lostReports.data?.find((report) => report.id === suggestedLostReportId)?.id;

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const create = useMutation({
    mutationFn: (v: FormValues) => claimsApi.create({
      foundReportId: foundReportId!,
      lostReportId: lostReportId || undefined,
      rationale: v.rationale,
    }),
    onSuccess: (claim) => {
      toast({ title: 'Claim submitted', description: 'Attach any private evidence next.' });
      router.push(`/claims/${claim.id}?justCreated=1`);
    },
    onError: (err: Error) =>
      toast({ variant: 'destructive', title: 'Submit failed', description: err.message }),
  });

  if (!foundReportId) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Claim</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Open a found report first, then click "This is mine" to start a claim.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>
          <ShieldCheck className="mr-2 inline h-5 w-5 text-accent" />
          Submit a claim
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {foundReport.data ? (
          <div className="rounded-md border p-3 text-sm">
            <div className="flex items-center gap-2">
              <Badge variant="success">FOUND</Badge>
              <span className="font-medium">{foundReport.data.item.title}</span>
            </div>
            <p className="mt-1 line-clamp-2 text-muted-foreground">{foundReport.data.description}</p>
          </div>
        ) : null}

        <form onSubmit={handleSubmit((v) => create.mutate(v))} className="space-y-4" noValidate>
          {lostReports.data?.length ? (
            <div className="space-y-2">
              <Label htmlFor="lostReportId">Your lost report (optional)</Label>
              <select
                id="lostReportId"
                className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                value={lostReportId ?? ''}
                onChange={(event) => setSelectedLostReportId(event.target.value)}
              >
                <option value="">Select a lost report</option>
                {lostReports.data.map((report) => (
                  <option key={report.id} value={report.id}>
                    {report.item.title} · {formatDateTime(report.lostAt)}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          {lostReports.isError ? (
            <p className="text-sm text-destructive">
              Could not load your lost reports. <button type="button" className="underline" onClick={() => void lostReports.refetch()}>Retry</button>
            </p>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="rationale">Why this is yours</Label>
            <Textarea
              id="rationale"
              rows={5}
              placeholder="Describe distinctive features, when and where you lost it, and what identifies it as yours. Do not include secret numbers here — attach those privately on the next step."
              {...register('rationale')}
            />
            {errors.rationale && <p className="text-xs text-destructive">{errors.rationale.message}</p>}
          </div>
          <div className="rounded-md border border-warning/40 bg-warning/5 p-3 text-xs text-muted-foreground">
            <Upload className="mr-1 inline h-3.5 w-3.5" /> Private evidence (receipts, serial-number photos, etc.) can be
            attached on the next page. It is never shown to other users.
          </div>
          <Button type="submit" disabled={create.isPending || foundReport.isPending || lostReports.isLoading}>
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
            Submit claim
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
