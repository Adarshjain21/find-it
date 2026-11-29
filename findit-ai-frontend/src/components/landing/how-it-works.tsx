'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Sparkles, Handshake, type LucideIcon } from 'lucide-react';
import { Reveal } from './motion-primitives';

type Step = {
  tag: string;
  title: string;
  body: string;
  icon: LucideIcon;
};

const steps: Step[] = [
  {
    tag: 'Step 01',
    title: 'File it in two taps.',
    icon: Camera,
    body: "Describe what you lost — or found. A photo helps, but a few honest words do fine. We'll tag the location and timestamp for you.",
  },
  {
    tag: 'Step 02',
    title: 'The AI listens on your campus.',
    icon: Sparkles,
    body: "Every new report is embedded and compared against every other. When something looks like yours, you get a quiet ping — no refreshing, no checking.",
  },
  {
    tag: 'Step 03',
    title: 'A real person signs off.',
    icon: Handshake,
    body: "You share a private detail only the owner would know. A moderator verifies, security holds the item, and you collect it from the gate.",
  },
];

/** Three-step timeline — the line between steps draws itself as you scroll. */
export function HowItWorks() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="how-it-works"
      className="scroll-mt-24 border-y border-border bg-card"
    >
      <div className="container grid gap-12 py-20 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-accent-deep">
              How it works
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 headline-display text-[clamp(2rem,4vw,3.25rem)]">
              Three steps,
              <br />
              <span className="accent-italic">no paperwork</span>.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-muted-foreground">
              Every item that comes back home went through exactly these three
              — in less time than it takes to realise you lost it.
            </p>
          </Reveal>
        </div>

        <ol className="relative flex flex-col gap-10">
          <motion.div
            initial={{ scaleY: 0 }}
            whileInView={{ scaleY: 1 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: prefersReduced ? 0.01 : 1.2, ease: [0.2, 0.7, 0.2, 1] }}
            style={{ transformOrigin: 'top' }}
            className="absolute left-[23px] top-3 bottom-3 w-px bg-gradient-to-b from-accent via-accent to-transparent"
          />

          {steps.map((step, i) => (
            <Reveal key={step.tag} delay={i * 0.15} as="li" className="relative flex gap-6">
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true, margin: '-100px' }}
                transition={{
                  duration: prefersReduced ? 0.01 : 0.5,
                  delay: i * 0.15 + 0.2,
                  ease: [0.2, 0.7, 0.2, 1],
                }}
                className="relative z-10 grid size-12 shrink-0 place-items-center rounded-full bg-background ring-1 ring-border"
              >
                <step.icon className="size-5 text-accent" />
              </motion.div>
              <div className="pt-1">
                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground">
                  {step.tag}
                </p>
                <h3 className="mt-1 font-display text-2xl leading-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {step.body}
                </p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}
