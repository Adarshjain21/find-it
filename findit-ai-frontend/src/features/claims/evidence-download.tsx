'use client';

import { useMutation } from '@tanstack/react-query';
import { Download, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toaster';
import { claimsApi } from '@/features/api/claims';

export function EvidenceDownload({ id }: { id: string }) {
  const download = useMutation({
    mutationFn: () => claimsApi.downloadEvidence(id),
    onSuccess: (file) => {
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      link.href = url;
      const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
      link.download = `evidence-${id.slice(0, 8)}.${extensions[file.type] ?? 'bin'}`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    onError: (error: Error) => toast({ variant: 'destructive', title: 'Could not download evidence', description: error.message }),
  });

  return (
    <Button size="sm" variant="outline" type="button" onClick={() => download.mutate()} disabled={download.isPending}>
      {download.isPending ? <Loader2 className="animate-spin" /> : <Download />} Download
    </Button>
  );
}
