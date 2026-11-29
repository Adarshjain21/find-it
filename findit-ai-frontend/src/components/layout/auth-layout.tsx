import { PublicNav } from '@/components/layout/public-nav';

export function AuthLayout({ title, description, children }: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicNav />
      <main className="auth-backdrop grid min-h-[calc(100dvh-4rem)] place-items-center px-4 py-8 sm:py-12">
        <section className="w-full max-w-md rounded-2xl border bg-card p-6 shadow-elev-md sm:p-8">
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="mt-2 leading-relaxed text-muted-foreground">{description}</p>
          <div className="mt-6">{children}</div>
        </section>
      </main>
    </>
  );
}
