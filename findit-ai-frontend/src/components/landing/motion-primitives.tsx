'use client';

import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

type Tag = 'div' | 'section' | 'article' | 'span' | 'li' | 'p' | 'h1' | 'h2' | 'h3';

type RevealProps = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: Tag;
};

/**
 * Fade-and-rise reveal on scroll-in. Honours prefers-reduced-motion by
 * collapsing to an instant fade.
 */
export function Reveal({
  children,
  delay = 0,
  y = 16,
  className,
  as = 'div',
}: RevealProps) {
  const prefersReduced = useReducedMotion();
  // Framer exposes motion.<tag> at runtime; dynamic key is safe but needs a cast.
  const Component = (motion as unknown as Record<Tag, typeof motion.div>)[as];

  return (
    <Component
      initial={{ opacity: 0, y: prefersReduced ? 0 : y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{
        duration: prefersReduced ? 0.01 : 0.6,
        delay,
        ease: [0.2, 0.7, 0.2, 1],
      }}
      className={className}
    >
      {children}
    </Component>
  );
}

/** Stagger container — reveal direct children with a small offset between each. */
export function Stagger({
  children,
  className,
  delayChildren = 0.08,
  stagger = 0.08,
}: {
  children: ReactNode;
  className?: string;
  delayChildren?: number;
  stagger?: number;
}) {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: '-60px' }}
      variants={{
        hidden: {},
        show: {
          transition: {
            delayChildren: prefersReduced ? 0 : delayChildren,
            staggerChildren: prefersReduced ? 0 : stagger,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** A child of <Stagger> — follows the parent's orchestration. */
export function StaggerItem({
  children,
  className,
  y = 14,
  as = 'div',
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  as?: 'div' | 'li' | 'article' | 'section';
}) {
  const Component = (
    motion as unknown as Record<'div' | 'li' | 'article' | 'section', typeof motion.div>
  )[as];
  return (
    <Component
      variants={{
        hidden: { opacity: 0, y },
        show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.7, 0.2, 1] } },
      }}
      className={className}
    >
      {children}
    </Component>
  );
}
