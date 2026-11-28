'use client';
import * as React from 'react';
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

/**
 * Backend streams item image bytes at /item-images/:id/content behind JWT auth.
 * We fetch as blob and set an object URL so the <img> tag can use it.
 */
export function ImageThumb({ imageId, alt = '', className, fallbackClassName }: Props) {
  const token = useAuthStore((s) => s.tokens?.accessToken);
  const [src, setSrc] = React.useState<string | null>(null);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    let revoke: string | null = null;
    setFailed(false);
    setSrc(null);
    if (!imageId) return undefined;
    const ctrl = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${PUBLIC_CONFIG.apiUrl}/item-images/${imageId}/content`, {
          signal: ctrl.signal,
          headers: token ? { authorization: `Bearer ${token}` } : undefined,
        });
        if (!res.ok) throw new Error(String(res.status));
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        revoke = url;
        setSrc(url);
      } catch {
        setFailed(true);
      }
    })();
    return () => {
      ctrl.abort();
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [imageId, token]);

  if (!imageId || failed) {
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
