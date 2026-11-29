'use client';

import { motion } from 'framer-motion';
import { Reveal, Stagger, StaggerItem } from './motion-primitives';

const stories = [
  {
    time: '09:12',
    place: 'LH-12, after econ class',
    line: '"I set my phone down for thirty seconds. By the time I came back, it was gone."',
    update: 'Reunited at 11:40 — found two rows behind.',
  },
  {
    time: '14:30',
    place: 'Library, second floor',
    line: '"I had the wallet when I sat down. I did not have it when I stood up."',
    update: 'Collected at 16:08 — security had it the whole time.',
  },
  {
    time: '18:56',
    place: 'Canteen, counter 3',
    line: '"The water bottle has my sister\'s sticker on it. It had to be that one."',
    update: 'Verified by the sticker. Handed over 19:22.',
  },
];

/** Campus story vignettes — letterpress-feeling quotes with a thin mark. */
export function Stories() {
  return (
    <section className="relative overflow-hidden bg-foreground py-20 text-background sm:py-28">
      <div
        aria-hidden
        className="absolute left-1/2 top-0 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl"
      />

      <div className="container relative">
        <div className="mx-auto max-w-2xl text-center">
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-accent">
              From this week
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 headline-display text-[clamp(2rem,4vw,3.25rem)]">
              Three things that <span className="accent-italic">came home</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 text-base text-background/70">
              Real shapes of real days. Names and numbers are changed, the clocks are not.
            </p>
          </Reveal>
        </div>

        <Stagger className="mt-14 grid gap-5 md:grid-cols-3">
          {stories.map((s) => (
            <StaggerItem key={s.time} as="article">
              <div className="flex h-full flex-col gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm">
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-background/50">
                  <span>{s.time}</span>
                  <span>{s.place}</span>
                </div>
                <p className="font-display text-xl leading-snug text-background">
                  {s.line}
                </p>
                <div className="mt-auto flex items-center gap-2 border-t border-white/10 pt-4 text-xs text-background/70">
                  <span className="inline-flex size-2 rounded-full bg-success" />
                  {s.update}
                </div>
              </div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
