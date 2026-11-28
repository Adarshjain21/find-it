import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';

const STEPS = [
  {
    title: 'Report in plain language',
    body: 'Describe what you lost or found — we extract category, color, brand, location, and date automatically.',
  },
  {
    title: 'AI keeps looking',
    body: 'Every new report is matched against the other side using semantic + visual + geospatial signals.',
  },
  {
    title: 'You get a notification',
    body: 'When a strong candidate appears, we notify both sides with a transparent explanation of why.',
  },
  {
    title: 'Claim with evidence',
    body: 'You submit private proof of ownership. An admin reviews it before any handover happens.',
  },
  {
    title: 'Hand over and close',
    body: 'Only after admin approval is the handover recorded, and the report is closed.',
  },
];

export default function HowItWorks() {
  return (
    <>
      <PublicNav />
      <main className="container py-16">
        <h1 className="text-3xl font-semibold tracking-tight">How FindIt AI works</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          A five-step flow built around <strong>explainability</strong> and <strong>verified ownership</strong>.
        </p>
        <ol className="mt-10 grid gap-4 md:grid-cols-5">
          {STEPS.map((s, i) => (
            <Card key={s.title}>
              <CardHeader>
                <div className="text-xs font-medium text-accent">Step {i + 1}</div>
                <CardTitle className="text-base">{s.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{s.body}</CardContent>
            </Card>
          ))}
        </ol>
        <p className="mt-10 max-w-2xl text-sm text-muted-foreground">
          Match scores quantify similarity, not ownership. We keep the ownership verification step
          strictly human-reviewed. <ArrowRight className="inline h-4 w-4" />
        </p>
      </main>
      <Footer />
    </>
  );
}
