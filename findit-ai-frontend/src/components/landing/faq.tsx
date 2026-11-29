'use client';

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Reveal } from './motion-primitives';

const questions: { q: string; a: string }[] = [
  {
    q: 'Do I need an account to use FindIt AI?',
    a: 'Yes — you need to sign up with your college email. We use it to scope every search to your campus, so you only see what matters.',
  },
  {
    q: 'Can I file a report without a photo?',
    a: "Yes. Write a few honest words — colour, material, something unusual about it. The AI reads text the same way it reads pictures.",
  },
  {
    q: 'How does the AI decide something looks like mine?',
    a: "It compares categories, colours, locations, and the words you wrote. When the overlap crosses a threshold, you get a ping. The final call — is this actually mine? — is always yours.",
  },
  {
    q: 'What stops someone from claiming an item that isn’t theirs?',
    a: "A private detail only the real owner would know. You share it with the moderator, not the finder. If it checks out, security releases the item. If it doesn’t, no one else sees what you shared.",
  },
  {
    q: 'Who reviews a claim?',
    a: "A moderator from your own college. Not an AI, not a stranger. They have the authority to approve, reject, or ask you for one more detail.",
  },
  {
    q: 'What if nothing matches?',
    a: "File a lost report anyway. New found reports come in every day, and your report goes into the same search space. You’ll get pinged if anything turns up — days later, weeks later, whenever.",
  },
];

function Item({ q, a, index }: { q: string; a: string; index: number }) {
  const [open, setOpen] = useState(false);
  const prefersReduced = useReducedMotion();

  return (
    <Reveal delay={index * 0.04} as="div" className="border-b border-border last:border-b-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="group flex w-full items-center justify-between gap-6 py-6 text-left"
      >
        <span className="font-display text-xl leading-tight text-foreground sm:text-2xl">
          {q}
        </span>
        <motion.span
          animate={prefersReduced ? undefined : { rotate: open ? 45 : 0 }}
          transition={{ duration: 0.25, ease: [0.2, 0.7, 0.2, 1] }}
          className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-background text-accent group-hover:bg-accent-soft"
        >
          <Plus className="size-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            key="content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.35, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-xl pb-6 pr-10 text-[15px] leading-relaxed text-muted-foreground">
              {a}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </Reveal>
  );
}

/** FAQ — editorial accordion, no chrome. */
export function FAQ() {
  return (
    <section id="faq" className="scroll-mt-24 border-y border-border bg-card">
      <div className="container grid gap-12 py-20 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div>
          <Reveal>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-accent-deep">
              FAQ
            </p>
          </Reveal>
          <Reveal delay={0.05}>
            <h2 className="mt-3 headline-display text-[clamp(2rem,4vw,3rem)]">
              Questions we hear
              <br />
              <span className="accent-italic">on day one</span>.
            </h2>
          </Reveal>
        </div>

        <div className="border-t border-border">
          {questions.map((item, i) => (
            <Item key={item.q} q={item.q} a={item.a} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
