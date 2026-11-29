'use client';
import * as React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import type { UserRole } from '@/types/api';
import { Skeleton } from '@/components/ui/skeleton';

interface Props {
  children: React.ReactNode;
  roles?: UserRole[];
}

export function ProtectedRoute({ children, roles }: Props) {
  const [hydrated, setHydrated] = React.useState(false);
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => {
    // Zustand persist hydrates on the client; defer until it has.
    setHydrated(true);
  }, []);

  React.useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      const next = encodeURIComponent((pathname ?? '/') + window.location.search);
      router.replace(`/login?next=${next}`);
      return;
    }
    if (roles && !roles.includes(user.role)) {
      router.replace('/dashboard');
    }
  }, [hydrated, user, roles, router, pathname]);

  if (!hydrated || !user || (roles && !roles.includes(user.role))) {
    return (
      <div className="container py-10 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }
  return <>{children}</>;
}
