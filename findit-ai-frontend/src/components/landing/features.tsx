'use client';

import { motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  Fingerprint,
  Image as ImageIcon,
  MapPin,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { Reveal, Stagger, StaggerItem } from './motion-primitives';

const features: { icon: LucideIcon; title: string; body: string; tag: string }[] = [
  {
    icon: ImageIcon,
    tag: '01 · Vision',
    title: 'Describe it or snap it.',
    body: "We embed your photo and your words into the same search space. Even a grainy phone picture finds its twin among thousands of posts.",
  },
  {
    icon: MapPin,
    tag: '02 · Location',
    title: 'Campus-only, campus-scoped.',
    body: "Nothing from other campuses leaks in, and nothing of yours leaks out. Your college is a world with its own map.",
  },
  {
    icon: Bell,
    tag: '03 · Notify',
    title: 'A ping only when it matters.',
    body: "No daily digests. No marketing. One notification when something that looks like yours turns up — and silence otherwise.",
  },
  {
    icon: Fingerprint,
    tag: '04 · Proof',
    title: 'Private verification, public dignity.',
    body: "Share a serial number, a receipt, or the colour of a sticker inside — only the moderator sees it. Public posts stay public-safe.",
  },
  {
    icon: ShieldCheck,
    tag: '05 · Custody',
    title: 'Chain of custody, recorded.',
    body: "Who found it, when, who held it, who collected it. Every handover is time-stamped and signed by security — never lost twice.",
  },
];

/** Why FindIt — five feature cards, staggered in. */
export function Features() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="container py-20 sm:py-28">
      <div className="mx-auto max-w-2xl text-center">
        <Reveal>
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-accent-deep">
            Why FindIt AI
          </p>
        </Reveal>
        <Reveal delay={0.05}>
          <h2 className="mt-3 headline-display text-[clamp(2rem,4vw,3.25rem)]">
            Everything a <span className="accent-italic">notice board</span>
            <br />
            could never do.
          </h2>
        </Reveal>
      </div>

      <Stagger className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {features.map((f, i) => (
          <StaggerItem key={f.tag} as="article" className="group">
            <motion.div
              whileHover={prefersReduced ? undefined : { y: -4 }}
              transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
              className={`relative flex h-full flex-col gap-5 overflow-hidden rounded-2xl border border-border bg-card p-6 transition-colors hover:border-accent/40 ${
                i === 0 ? 'lg:col-span-1' : ''
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
                  <f.icon className="size-5" />
                </span>
                <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted-foreground">
                  {f.tag}
                </span>
              </div>
              <div>
                <h3 className="font-display text-2xl leading-tight text-foreground">
                  {f.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {f.body}
                </p>
              </div>
              <div
                aria-hidden
                className="pointer-events-none absolute -bottom-10 -right-10 size-28 rounded-full bg-accent/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
              />
            </motion.div>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}
