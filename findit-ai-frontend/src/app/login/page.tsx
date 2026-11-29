import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { LoginForm } from '@/features/auth/login-form';
import { BrandMark } from '@/components/shared/brand-mark';

export const metadata = { title: 'Log in' };

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-hero">
      <PublicNav />
      <main className="container flex min-h-[calc(100vh-4rem)] items-center justify-center py-10">
        <div className="relative w-full max-w-md">
          <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" aria-hidden />
          <div className="rounded-2xl border border-border/80 bg-card/95 p-8 shadow-elev-lg ring-subtle backdrop-blur">
            <div className="mb-8 flex items-center gap-2.5">
              <BrandMark size="h-8 w-8" />
              <span className="flex items-baseline gap-1 font-semibold tracking-tight">
                <span>FindIt</span>
                <span className="font-display text-lg italic text-accent">ai</span>
              </span>
            </div>
            <h1 className="font-display text-4xl leading-none text-foreground">
              Welcome <span className="italic text-accent">back</span>.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Pick up where you left off — your reports and matches are waiting.
            </p>
            <div className="mt-7">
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
        </div>
      </main>
    </div>
  );
}
