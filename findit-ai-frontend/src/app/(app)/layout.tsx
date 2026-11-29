import { AppShell } from '@/components/layout/app-shell';

/**
 * Authenticated shell. The auth gate lives in src/middleware.ts: unauthenticated
 * visitors are redirected to /login before this layout ever renders, so the
 * previous client-side <ProtectedRoute> wrapper only added a hydration flash.
 * Admin-only pages keep their own role-based <ProtectedRoute> in (admin)/layout.tsx.
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
