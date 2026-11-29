'use client';

import { motion, useReducedMotion } from 'framer-motion';

const items = [
  'Hostel C corridor',
  'Library · Floor 2',
  'Canteen · near counter 3',
  'Main gate security',
  'Lecture hall LH-12',
  'Sports complex locker room',
  'Shuttle stop · east wing',
  'Auditorium balcony',
  'Lab block B · Room 204',
];

/** Thin horizontal marquee of campus locations — sets context without decoration. */
export function LocationMarquee() {
  const prefersReduced = useReducedMotion();

  return (
    <section
      aria-hidden
      className="relative overflow-hidden border-y border-border bg-card/60 py-5"
    >
      <motion.div
        animate={prefersReduced ? undefined : { x: ['0%', '-50%'] }}
        transition={{ duration: 42, repeat: Infinity, ease: 'linear' }}
        className="flex min-w-max gap-10 font-display text-2xl text-muted-foreground"
      >
        {[...items, ...items].map((item, i) => (
          <span key={i} className="flex items-center gap-10">
            <span className="whitespace-nowrap">{item}</span>
            <span className="size-1.5 rounded-full bg-accent/40" />
          </span>
        ))}
      </motion.div>
    </section>
  );
}
