import * as React from 'react';
import { cn } from '@/lib/cn';

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

/**
 * EmptyState — presence, not absence. Renders a small "missing poster" card
 * with a torn-paper tape feel so empty views feel like part of the product,
 * not a placeholder. Pass `icon` to override the default illustration.
 */
export function EmptyState({ icon, title, description, action, className, ...props }: Props) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-muted/20 p-10 text-center',
        className,
      )}
      {...props}
    >
      {icon ? (
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent ring-4 ring-accent/10">
          {icon}
        </div>
      ) : (
        <MissingPoster />
      )}
      <h3 className="font-display text-2xl leading-tight text-foreground">{title}</h3>
      {description ? (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

function MissingPoster() {
  return (
    <div className="relative mb-6 w-28">
      {/* Masking tape */}
      <span
        className="absolute -top-2 left-1/2 h-4 w-14 -translate-x-1/2 -rotate-[4deg] rounded-sm bg-accent/30"
        aria-hidden
      />
      <div className="rotate-[-3deg] rounded-md border border-border/80 bg-card p-3 shadow-elev-md ring-subtle">
        <div className="font-mono text-[9px] font-semibold uppercase tracking-[0.2em] text-accent">
          Missing
        </div>
        <svg
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mx-auto mt-1 h-10 w-10 text-foreground/70"
          aria-hidden
        >
          <path d="M24 43c-8.4-10-14-17.2-14-24.6a14 14 0 1 1 28 0c0 7.4-5.6 14.6-14 24.6z" />
          <circle cx="22" cy="18.4" r="5.6" />
          <path d="m26.3 22.6 4.8 4.8" />
        </svg>
        <div className="mt-1 h-1 w-full rounded-full bg-muted" />
        <div className="mt-1 h-1 w-3/4 rounded-full bg-muted" />
      </div>
    </div>
  );
}
