import * as React from 'react';
import { cn } from '@/lib/cn';

interface Props extends React.SVGProps<SVGSVGElement> {
  /** Render as a tinted chip (default) or a plain inline glyph. */
  variant?: 'chip' | 'glyph';
  className?: string;
  /** Tailwind size classes applied to the chip container, e.g. "size-8". */
  size?: string;
}

/**
 * FindIt AI brand mark — a rounded capital "F" whose missing lower bar is
 * replaced by a locator dot in the accent colour. Reads as the letter, a
 * drop-pin, and a found-signal all at once; monochrome fallback keeps the
 * dot in the accent token, the strokes in currentColor.
 */
export function BrandMark({ variant = 'chip', className, size = 'size-8', ...rest }: Props) {
  const Glyph = (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden {...rest}>
      <path
        d="M7.25 5.25h9"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M7.25 5.25v13.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M7.25 11.9h6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle
        cx="16.4"
        cy="16.6"
        r="2.5"
        fill="hsl(var(--accent))"
      />
      <circle
        cx="16.4"
        cy="16.6"
        r="4.5"
        stroke="hsl(var(--accent))"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
    </svg>
  );

  if (variant === 'glyph') {
    return React.cloneElement(Glyph, { className: cn('text-foreground', className) });
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-[0.65rem]',
        'bg-foreground text-background shadow-elev-sm',
        'ring-1 ring-foreground/10',
        size,
        className,
      )}
    >
      {React.cloneElement(Glyph, { className: 'size-[72%]' })}
    </span>
  );
}
