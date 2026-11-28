import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { LoginForm } from '@/features/auth/login-form';
import { Sparkles } from 'lucide-react';

export const metadata = { title: 'Log in' };

export default function LoginPage() {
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
            <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Log in to see your reports and matches.
            </p>
            <div className="mt-6">
              <LoginForm />
            </div>
            <div className="mt-6 flex items-center justify-between text-sm">
              <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:text-accent hover:underline">
                Create an account
              </Link>
              <Link href="/forgot-password" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
                Forgot password?
              </Link>
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            <Sparkles className="mr-1 inline h-3 w-3" />
            Demo: <code className="rounded bg-muted px-1 py-0.5 font-mono">alice@demo.local</code>
            {' / '}
            <code className="rounded bg-muted px-1 py-0.5 font-mono">ChangeMe!123</code>
          </p>
        </div>
      </main>
    </div>
  );
}
