'use client';
import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@/lib/auth-store';
import { PUBLIC_CONFIG } from '@/config/env';
import { cn } from '@/lib/cn';
import { ImageOff } from 'lucide-react';

interface Props {
  imageId?: string | null;
  alt?: string;
  className?: string;
  fallbackClassName?: string;
}

async function fetchImageBlob(
  imageId: string,
  token: string | undefined,
  signal: AbortSignal,
): Promise<Blob> {
  const res = await fetch(`${PUBLIC_CONFIG.apiUrl}/item-images/${imageId}/content`, {
    signal,
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) throw new Error(String(res.status));
  return res.blob();
}

/**
 * Backend streams item image bytes at /item-images/:id/content behind JWT auth.
 * We fetch as blob via React Query (dedupes concurrent fetches for the same id,
 * caches the Blob across navigations) and create a per-component object URL that
 * we revoke on unmount.
 */
export function ImageThumb({ imageId, alt = '', className, fallbackClassName }: Props) {
  const token = useAuthStore((s) => s.tokens?.accessToken);

  const query = useQuery({
    queryKey: ['image-blob', imageId],
    queryFn: ({ signal }) => fetchImageBlob(imageId as string, token, signal),
    enabled: !!imageId,
    staleTime: 10 * 60_000,
    gcTime: 30 * 60_000,
    retry: 1,
  });

  const [src, setSrc] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!query.data) {
      setSrc(null);
      return;
    }
    const url = URL.createObjectURL(query.data);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [query.data]);

  if (!imageId || query.isError) {
    return (
      <div
        className={cn(
          'flex items-center justify-center rounded-md border bg-muted/40 text-muted-foreground',
          fallbackClassName ?? className,
        )}
      >
        <ImageOff className="h-5 w-5" />
      </div>
    );
  }
  if (!src) return <div className={cn('shimmer rounded-md bg-muted', className)} />;
  return <img src={src} alt={alt} className={cn('rounded-md object-cover', className)} />;
}
