'use client';
import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { claimsApi } from '@/features/api/claims';
import { EvidenceDownload } from './evidence-download';
import { toast } from '@/components/ui/toaster';
import { formatDateTime } from '@/lib/format';
import type { ClaimStatus } from '@/types/api';
import { Check, Upload } from 'lucide-react';

const STATUS_BADGE: Record<ClaimStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive' | 'muted' | 'secondary' }> = {
  PENDING: { label: 'Pending review', variant: 'warning' },
  UNDER_REVIEW: { label: 'Under review', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'success' },
  REJECTED: { label: 'Rejected', variant: 'destructive' },
  CANCELLED: { label: 'Cancelled', variant: 'muted' },
  COMPLETED: { label: 'Completed', variant: 'success' },
};

const NEXT_STEP: Record<ClaimStatus, string> = {
  PENDING: 'Add private proof of ownership while your claim is waiting for review.',
  UNDER_REVIEW: 'Your campus team is reviewing your claim. You can still add private evidence.',
  APPROVED: 'Your campus team will contact you to arrange pickup.',
  REJECTED: 'Review the decision below for any note from your campus team.',
  CANCELLED: 'This claim has been closed.',
  COMPLETED: 'The handover is complete. You can see the pickup details below.',
};

export function ClaimDetail({ id }: { id: string }) {
  const qc = useQueryClient();
  const claim = useQuery({ queryKey: ['claim', id], queryFn: () => claimsApi.get(id) });

  if (claim.isPending) {
    return (
      <div className="container space-y-4 py-8">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-48" />
      </div>
    );
  }
  if (claim.error) {
    return (
      <div className="container py-8">
        <ErrorState title="Claim not available" description={(claim.error as Error).message} />
      </div>
    );
  }
  const c = claim.data!;
  const sb = STATUS_BADGE[c.status];

  return (
    <div className="container max-w-4xl space-y-6 py-8">
      <Link href="/claims/mine" className="inline-block text-sm font-medium text-accent hover:underline">My claims</Link>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">Claim details</h1>
          <p className="text-sm text-muted-foreground">
            Submitted {formatDateTime(c.createdAt)} ·{' '}
            {c.reviewedAt ? `Reviewed ${formatDateTime(c.reviewedAt)}` : 'Awaiting review'}
          </p>
        </div>
        <Badge variant={sb.variant}>{sb.label}</Badge>
      </header>

      <section aria-label="Claim progress" className="rounded-2xl border bg-card p-5 sm:p-6">
        {c.status !== 'REJECTED' && c.status !== 'CANCELLED' ? (
          <ol className="grid gap-3 sm:grid-cols-3">
            {['Submitted', 'Campus review', 'Handover'].map((label, index) => {
              const activeIndex = c.status === 'COMPLETED' ? 3 : c.status === 'APPROVED' ? 2 : 1;
              return (
                <li key={label} aria-current={index === activeIndex ? 'step' : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${index <= activeIndex ? 'bg-accent-soft text-accent' : 'bg-muted text-muted-foreground'}`}>
                  {index < activeIndex ? <Check className="size-4" aria-label="Complete" /> : <span aria-hidden>{index + 1}.</span>}
                  {label}
                </li>
              );
            })}
          </ol>
        ) : null}
        <p className="mt-3 text-sm text-muted-foreground">{NEXT_STEP[c.status]}</p>
      </section>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ownership explanation</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm">{c.rationale}</p>
          {c.rejectionReason ? (
            <p className="mt-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
              <strong>Admin note:</strong> {c.rejectionReason}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <EvidenceSection
        claimId={id}
        evidences={c.verifications ?? []}
        canUpload={c.status === 'PENDING' || c.status === 'UNDER_REVIEW'}
        onUploaded={() => qc.invalidateQueries({ queryKey: ['claim', id] })}
      />

      {c.handover ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Handover</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>Recipient: {c.handover.recipientName}</p>
            {c.handover.locationLabel ? <p>Location: {c.handover.locationLabel}</p> : null}
            <p>At {formatDateTime(c.handover.handoverAt)}</p>
          </CardContent>
        </Card>
      ) : null}

    </div>
  );
}

function EvidenceSection({
  claimId,
  evidences,
  canUpload,
  onUploaded,
}: {
  claimId: string;
  evidences: import('@/types/api').ClaimVerification[];
  canUpload: boolean;
  onUploaded: () => void;
}) {
  const [file, setFile] = React.useState<File | null>(null);
  const [evidenceType, setEvidenceType] = React.useState('receipt');
  const [description, setDescription] = React.useState('');

  const upload = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error('No file');
      return claimsApi.uploadEvidence(claimId, file, evidenceType, description || undefined);
    },
    onSuccess: () => {
      setFile(null);
      setDescription('');
      toast({ title: 'Evidence uploaded' });
      onUploaded();
    },
    onError: (err: Error) => toast({ variant: 'destructive', title: 'Upload failed', description: err.message }),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Private evidence</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {evidences.length === 0 ? (
          <p className="text-sm text-muted-foreground">No evidence uploaded yet.</p>
        ) : (
          <ul className="space-y-2">
            {evidences.map((e) => (
              <li key={e.id} className="flex items-center justify-between rounded-md border p-3 text-sm">
                <div>
                  <div className="font-medium">{e.evidenceType}</div>
                  {e.description ? <div className="text-xs text-muted-foreground">{e.description}</div> : null}
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {e.mimeType} · {Math.round(e.sizeBytes / 1024)} KB · {formatDateTime(e.uploadedAt)}
                  </div>
                </div>
                <EvidenceDownload id={e.id} />
              </li>
            ))}
          </ul>
        )}

        {canUpload ? (
          <div className="rounded-md border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Evidence type</Label>
                <Input value={evidenceType} onChange={(e) => setEvidenceType(e.target.value)} placeholder="receipt / serial / photo" />
              </div>
              <div className="space-y-1">
                <Label>File</Label>
                <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <Label>Description (optional)</Label>
                <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} />
              </div>
            </div>
            <Button className="mt-3" onClick={() => upload.mutate()} disabled={!file || upload.isPending}>
              <Upload className="h-4 w-4" /> Upload
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              Evidence is private: only you and college admins can open it.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
