import { ProtectedRoute } from '@/features/auth/protected-route';
import { AdminShell } from '@/components/layout/admin-shell';

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute roles={['ADMIN', 'MODERATOR', 'SUPER_ADMIN']}>
      <AdminShell>{children}</AdminShell>
    </ProtectedRoute>
  );
}
