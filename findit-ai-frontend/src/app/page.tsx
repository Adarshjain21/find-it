import Link from 'next/link';
import { Camera, ClipboardList, Search, PackageCheck, ShieldCheck, MapPin } from 'lucide-react';
import { PublicNav } from '@/components/layout/public-nav';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';

const steps = [
  { icon: ClipboardList, title: 'File a report', body: 'Add a description, location and photo so others can recognize the item.' },
  { icon: Search, title: 'Check for a match', body: 'Search by description or photo. FindIt can also notify you about possible matches.' },
  { icon: ShieldCheck, title: 'Verify and collect', body: 'Submit private proof of ownership. Your campus team reviews the claim and records the handover.' },
];

export default function HomePage() {
  return (
    <>
      <PublicNav />
      <main>
        <section className="container grid items-center gap-9 py-10 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:py-20">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1.5 text-sm font-semibold text-accent">
              <MapPin className="size-4" /> Campus lost and found
            </p>
            <h1 className="max-w-xl text-[clamp(2.65rem,6vw,5rem)] font-semibold leading-[0.99] tracking-[-0.06em]">
              Lost something on campus?
            </h1>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">
              Search for your item, report what’s missing, or help someone get their belongings back.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="xl"><Link href="/search"><Search /> Search items</Link></Button>
              <Button asChild size="xl" variant="outline"><Link href="/report/lost">Report a lost item</Link></Button>
            </div>
            <Link href="/report/found" className="mt-5 inline-flex items-center gap-2 font-medium text-accent hover:underline">
              <PackageCheck className="size-5" /> Report an item you found
            </Link>
          </div>
          <div className="campus-photo relative isolate aspect-[5/4] overflow-hidden rounded-[1.75rem] bg-secondary">
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 bg-[#102923]/95 p-4 text-white sm:p-5">
              <div className="rounded-lg bg-white/10 p-2"><Camera className="size-5" /></div>
              <p className="text-sm leading-snug">A photo can help identify a lost or found item.</p>
            </div>
          </div>
        </section>

        <section className="border-y bg-card">
          <div className="container py-12 sm:py-16">
            <h2 className="text-3xl font-semibold">How it works</h2>
            <ol className="mt-7 grid gap-4 md:grid-cols-3">
              {steps.map(({ icon: Icon, title, body }) => (
                <li key={title} className="rounded-2xl border bg-background p-5 sm:p-6">
                  <Icon className="mb-5 size-6 text-accent" />
                  <h3 className="text-lg font-semibold">{title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ol>
            <Link href="/how-it-works" className="mt-6 inline-block font-semibold text-accent hover:underline">See the recovery process</Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
