'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Editorial hero — serif display with an emerald italic accent, a live locator
 * ping to the right, two CTAs, and a quiet trust row.
 */
export function Hero() {
  const prefersReduced = useReducedMotion();

  return (
    <section className="relative overflow-hidden">
      <div className="bg-paper-grain">
        <div className="relative">
          <div className="container grid grid-cols-1 items-center gap-10 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-28">
            {/* Left: copy */}
            <div className="relative z-10 flex flex-col gap-7">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
                className="flex items-center gap-3 font-mono text-xs uppercase tracking-[0.1em] text-muted-foreground"
              >
                <span className="inline-flex size-2 rounded-full bg-accent" />
                Campus lost &amp; found · now with AI
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1], delay: 0.05 }}
                className="headline-display text-[clamp(2.75rem,7vw,5.5rem)]"
              >
                Your campus
                <br />
                <span className="accent-italic">found it</span> before
                <br />
                you panicked.
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1], delay: 0.18 }}
                className="max-w-lg text-lg leading-relaxed text-muted-foreground"
              >
                File a report in two taps. Our AI matches it against every
                found item on your campus and pings you the moment it sees
                something that looks like yours.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1], delay: 0.28 }}
                className="flex flex-wrap items-center gap-3"
              >
                <Button
                  asChild
                  size="xl"
                  className="bg-accent text-white hover:bg-accent-deep"
                >
                  <Link href="/report/lost">
                    Report a lost item
                    <ArrowUpRight className="ml-1 size-4" />
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline">
                  <Link href="/search">
                    <Search className="size-4" /> Search campus reports
                  </Link>
                </Button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.5 }}
                className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground"
              >
                <span className="font-mono uppercase tracking-[0.08em]">
                  Reunions today
                </span>
                <span className="font-display text-xl text-foreground">
                  412
                </span>
                <span className="h-4 w-px bg-border" />
                <span className="font-mono uppercase tracking-[0.08em]">
                  Avg. time to match
                </span>
                <span className="font-display text-xl text-foreground">
                  3h 12m
                </span>
              </motion.div>
            </div>

            {/* Right: locator ping on a card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1], delay: 0.1 }}
              className="relative mx-auto w-full max-w-md"
            >
              <div className="relative overflow-hidden rounded-[1.75rem] border border-border bg-card p-8 shadow-elev-lg sm:p-10">
                <div className="noise-layer rounded-[1.75rem]" />

                <div className="relative flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 rounded-full bg-accent-soft px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-accent-ink">
                    <span className="size-1.5 animate-pulse rounded-full bg-accent" />
                    Match engine · live
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    RP-7F21
                  </span>
                </div>

                <div className="relative mt-10 grid place-items-center">
                  <div className="brand-ping">
                    <span className="ring" />
                    <span className="ring" />
                    <span className="ring" />
                    <span className="dot" />
                  </div>
                </div>

                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 1.2 }}
                  className="relative mt-8 text-center font-display text-2xl leading-tight text-foreground"
                >
                  Someone handed in a black leather wallet.
                </motion.p>
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 1.5 }}
                  className="relative mt-3 text-center text-sm text-muted-foreground"
                >
                  Found 180 m from where you lost yours, 90 minutes later.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.6, delay: 1.8 }}
                  className="relative mt-6 flex items-center justify-between rounded-xl border border-accent/30 bg-accent-soft/60 px-4 py-3"
                >
                  <span className="font-mono text-xs uppercase tracking-[0.08em] text-accent-ink">
                    Confidence
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative h-1.5 w-28 overflow-hidden rounded-full bg-accent/15">
                      <motion.span
                        initial={{ width: 0 }}
                        animate={{ width: prefersReduced ? '83%' : '83%' }}
                        transition={{ duration: 1.2, delay: 1.9, ease: [0.2, 0.7, 0.2, 1] }}
                        className="absolute inset-y-0 left-0 bg-accent"
                      />
                    </div>
                    <span className="font-mono text-sm text-accent-ink">0.83</span>
                  </div>
                </motion.div>
              </div>

              {/* Floating caption cards */}
              <motion.div
                initial={{ opacity: 0, x: -20, y: 10 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.8, delay: 1.4 }}
                className="absolute -left-4 top-24 hidden rotate-[-6deg] rounded-xl border border-border bg-background px-3 py-2 shadow-elev sm:block"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-muted-foreground">
                  Lost · 10:48
                </p>
                <p className="font-display text-sm text-foreground">
                  Wallet, hostel C
                </p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, x: 20, y: 10 }}
                animate={{ opacity: 1, x: 0, y: 0 }}
                transition={{ duration: 0.8, delay: 1.7 }}
                className="absolute -right-4 bottom-20 hidden rotate-[5deg] rounded-xl border border-success/40 bg-success-soft px-3 py-2 shadow-elev sm:block"
              >
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-success-ink">
                  Found · 12:21
                </p>
                <p className="font-display text-sm text-success-ink">
                  Wallet, gate 2
                </p>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
