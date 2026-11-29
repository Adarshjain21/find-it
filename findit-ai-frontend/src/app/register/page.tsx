import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { RegisterForm } from '@/features/auth/register-form';
import { BrandMark } from '@/components/shared/brand-mark';

export const metadata = { title: 'Sign up' };

export default function RegisterPage() {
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
              Start finding <span className="italic text-accent">things</span>.
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Takes about 30 seconds. Your college email is enough.
            </p>
            <div className="mt-7">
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
