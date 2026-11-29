'use client';
import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ErrorState } from '@/components/ui/error-state';
import { claimsApi } from '@/features/api/claims';
import { EvidenceDownload } from '@/features/claims/evidence-download';
import { toast } from '@/components/ui/toaster';
import { formatDateTime } from '@/lib/format';
import { Check, X, HandCoins } from 'lucide-react';

export default function AdminClaimReview() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const qc = useQueryClient();
  const claim = useQuery({ queryKey: ['claim', id], queryFn: () => claimsApi.get(id) });

  const [rejection, setRejection] = React.useState('');
  const [handover, setHandover] = React.useState({
    recipientName: '',
    recipientIdType: '',
    recipientIdNumber: '',
    locationLabel: '',
    notes: '',
  });

  const review = useMutation({
    mutationFn: (status: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW') =>
      claimsApi.review(id, { status, rejectionReason: status === 'REJECTED' ? rejection : undefined }),
    onSuccess: () => {
      toast({ title: 'Claim updated' });
      qc.invalidateQueries({ queryKey: ['claim', id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
    },
    onError: (err: Error) => toast({ variant: 'destructive', title: 'Review failed', description: err.message }),
  });

  const doHandover = useMutation({
    mutationFn: () => claimsApi.handover(id, {
      recipientName: handover.recipientName.trim(),
      recipientIdType: handover.recipientIdType.trim() || undefined,
      recipientIdNumber: handover.recipientIdNumber.trim() || undefined,
      locationLabel: handover.locationLabel.trim() || undefined,
      notes: handover.notes.trim() || undefined,
    }),
    onSuccess: () => {
      toast({ title: 'Handover recorded' });
      qc.invalidateQueries({ queryKey: ['claim', id] });
      qc.invalidateQueries({ queryKey: ['claims'] });
      qc.invalidateQueries({ queryKey: ['analytics'] });
      qc.invalidateQueries({ queryKey: ['lost-reports'] });
      qc.invalidateQueries({ queryKey: ['found-reports'] });
      router.push('/admin/claims');
    },
    onError: (err: Error) => toast({ variant: 'destructive', title: 'Handover failed', description: err.message }),
  });

  if (claim.isPending) return <Skeleton className="h-64" />;
  if (claim.error) return <ErrorState description={(claim.error as Error).message} />;
  const c = claim.data!;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Submitted {formatDateTime(c.createdAt)}</p>
        </div>
        <Badge variant="warning">{c.status}</Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Rationale</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="whitespace-pre-wrap text-sm">{c.rationale}</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Private evidence</CardTitle>
        </CardHeader>
        <CardContent>
          {(c.verifications ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">Claimant has not attached evidence yet.</p>
          ) : (
            <ul className="space-y-2">
              {c.verifications!.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm">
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
        </CardContent>
      </Card>

      {(c.status === 'PENDING' || c.status === 'UNDER_REVIEW') ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Decision</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              value={rejection}
              onChange={(e) => setRejection(e.target.value)}
              placeholder="Reason, if rejecting (shown to the claimant)…"
              rows={3}
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => review.mutate('UNDER_REVIEW')}>
                Mark under review
              </Button>
              <Button onClick={() => review.mutate('APPROVED')} disabled={review.isPending}>
                <Check className="h-4 w-4" /> Approve
              </Button>
              <Button variant="destructive" onClick={() => review.mutate('REJECTED')} disabled={review.isPending || rejection.length < 3}>
                <X className="h-4 w-4" /> Reject
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {c.status === 'APPROVED' ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              <HandCoins className="mr-1 inline h-4 w-4" /> Record physical handover
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Recipient name</Label>
              <Input value={handover.recipientName} onChange={(e) => setHandover({ ...handover, recipientName: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>ID type</Label>
              <Input value={handover.recipientIdType} onChange={(e) => setHandover({ ...handover, recipientIdType: e.target.value })} placeholder="e.g. Student ID" />
            </div>
            <div className="space-y-1">
              <Label>ID number</Label>
              <Input value={handover.recipientIdNumber} onChange={(e) => setHandover({ ...handover, recipientIdNumber: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Location</Label>
              <Input value={handover.locationLabel} onChange={(e) => setHandover({ ...handover, locationLabel: e.target.value })} />
            </div>
            <div className="sm:col-span-2 space-y-1">
              <Label>Notes</Label>
              <Textarea value={handover.notes} onChange={(e) => setHandover({ ...handover, notes: e.target.value })} rows={2} />
            </div>
            <div className="sm:col-span-2">
              <Button onClick={() => doHandover.mutate()} disabled={!handover.recipientName.trim() || doHandover.isPending}>
                Record handover
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
