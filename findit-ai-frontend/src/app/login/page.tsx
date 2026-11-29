import Link from 'next/link';
import { AuthLayout } from '@/components/layout/auth-layout';
import { LoginForm } from '@/features/auth/login-form';

export const metadata = { title: 'Log in' };

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = typeof searchParams.next === 'string' ? `?next=${encodeURIComponent(searchParams.next)}` : '';
  return (
    <AuthLayout title="Log in" description="Use your campus account to search, file reports and follow claims.">
      <LoginForm />
      <div className="mt-6 flex flex-wrap justify-between gap-3 border-t pt-5 text-sm font-medium text-accent">
        <Link href={`/register${next}`} className="hover:underline">Create an account</Link>
        <Link href="/forgot-password" className="hover:underline">Forgot password?</Link>
      </div>
    </AuthLayout>
  );
}
