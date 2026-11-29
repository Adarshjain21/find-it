import Link from 'next/link';
import { AuthLayout } from '@/components/layout/auth-layout';
import { RegisterForm } from '@/features/auth/register-form';

export const metadata = { title: 'Sign up' };

export default function RegisterPage({ searchParams }: { searchParams: { next?: string } }) {
  const next = typeof searchParams.next === 'string' ? `?next=${encodeURIComponent(searchParams.next)}` : '';
  return (
    <AuthLayout title="Create an account" description="Choose your college to see reports from your campus.">
      <RegisterForm />
      <p className="mt-6 border-t pt-5 text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href={`/login${next}`} className="font-semibold text-accent hover:underline">Log in</Link>
      </p>
    </AuthLayout>
  );
}
