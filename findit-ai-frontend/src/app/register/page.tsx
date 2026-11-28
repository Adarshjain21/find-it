import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { RegisterForm } from '@/features/auth/register-form';

export const metadata = { title: 'Sign up' };

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-hero">
      <PublicNav />
      <main className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-10">
        <div className="relative w-full max-w-md">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-accent/15 via-transparent to-accent-2/15 blur-2xl" aria-hidden />
          <div className="rounded-2xl border border-border/80 bg-card/95 p-8 shadow-elev-lg ring-subtle backdrop-blur">
            <div className="mb-6 flex items-center gap-2.5">
              <span className="brand-mark text-sm font-bold">F</span>
              <span className="font-semibold tracking-tight">
                Find<span className="text-gradient">It</span>
                <span className="text-muted-foreground"> AI</span>
              </span>
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Takes about 30 seconds. No credit card.
            </p>
            <div className="mt-6">
              <RegisterForm />
            </div>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already have one?{' '}
              <Link href="/login" className="font-medium text-foreground underline-offset-4 hover:text-accent hover:underline">
                Log in
              </Link>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
