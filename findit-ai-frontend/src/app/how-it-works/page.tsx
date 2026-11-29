import Link from 'next/link';
import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';

const steps = [
  ['File a report', 'Describe the item and where it went missing or was found. Add a clear photo if you have one.'],
  ['Look for a match', 'Search by description or photo. Check your notifications for suggested matches as new reports come in.'],
  ['Compare the reports', 'Check the photo, location and date. A match score tells you how similar the reports are.'],
  ['Submit a claim', 'Open the found report and start an ownership claim. Link your lost report if you have one and attach proof privately.'],
  ['Collect the item', 'Your campus team reviews the claim and arranges pickup if approved. Check My claims to follow the handover.'],
];

export default function HowItWorks() {
  return (
    <>
      <PublicNav />
      <main className="container grid gap-9 py-12 md:grid-cols-[1fr_1.35fr] md:py-20">
        <header>
          <h1 className="text-4xl font-semibold sm:text-5xl">How FindIt works</h1>
          <p className="mt-4 max-w-sm text-lg text-muted-foreground">Follow an item from the first report to a verified handover.</p>
          <Button asChild className="mt-6"><Link href="/search">Search items</Link></Button>
        </header>
        <ol className="space-y-3">
          {steps.map(([title, body], index) => (
            <li key={title} className="flex gap-4 rounded-2xl border bg-card p-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent">{index + 1}</span>
              <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 leading-relaxed text-muted-foreground">{body}</p></div>
            </li>
          ))}
        </ol>
      </main>
      <Footer />
    </>
  );
}
