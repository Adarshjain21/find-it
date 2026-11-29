'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Reveal } from './motion-primitives';

/** Final CTA — emerald canvas, oversized editorial line, two clear routes. */
export function FinalCTA() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="container py-20 sm:py-28">
      <div className="relative overflow-hidden rounded-[2rem] bg-accent px-8 py-16 text-white sm:px-14 sm:py-20">
        {/* Decorative concentric rings */}
        <motion.svg
          aria-hidden
          viewBox="0 0 400 400"
          className="absolute -right-24 -top-24 size-[32rem] opacity-25 sm:opacity-30"
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ duration: 120, repeat: Infinity, ease: 'linear' }}
        >
          {[50, 90, 130, 170, 210, 250].map((r) => (
            <circle
              key={r}
              cx="200"
              cy="200"
              r={r}
              fill="none"
              stroke="white"
              strokeWidth="1"
              opacity="0.4"
            />
          ))}
          <circle cx="200" cy="200" r="12" fill="white" />
        </motion.svg>

        <Reveal className="relative max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.1em] text-white/80">
            Ready?
          </p>
        </Reveal>

        <Reveal delay={0.05}>
          <h2 className="relative mt-4 headline-display text-[clamp(2.25rem,6vw,4.5rem)] text-white">
            File it now.
            <br />
            <span className="italic text-white/90">
              Have it back by lunch.
            </span>
          </h2>
        </Reveal>

        <Reveal delay={0.12}>
          <p className="relative mt-6 max-w-lg text-lg leading-relaxed text-white/85">
            Thirty seconds to describe. Zero obligation if nothing turns up. We
            only notify you when there is something real to say.
          </p>
        </Reveal>

        <Reveal delay={0.2}>
          <div className="relative mt-10 flex flex-wrap gap-3">
            <Button
              asChild
              size="xl"
              className="bg-white text-accent-ink hover:bg-white/90"
            >
              <Link href="/register">
                Create your campus account
                <ArrowUpRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="xl"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              <Link href="/how-it-works">How it works</Link>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
