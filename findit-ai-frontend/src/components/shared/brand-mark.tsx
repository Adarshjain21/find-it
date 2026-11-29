import * as React from 'react';
import { cn } from '@/lib/cn';

interface Props extends React.SVGProps<SVGSVGElement> {
  /** Render as a tinted chip (default) or a plain inline glyph. */
  variant?: 'chip' | 'glyph';
  className?: string;
  /** Tailwind size classes applied to the chip container, e.g. "h-7 w-7". */
  size?: string;
}

/**
 * FindIt brand mark: a map pin crossed with a magnifying-glass.
 * One SVG, clean at any size, inherits color via currentColor so it works in
 * both the saffron-tinted chip and a neutral glyph.
 */
export function BrandMark({ variant = 'chip', className, size = 'h-7 w-7', ...rest }: Props) {
  const Glyph = (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {/* Pin outline — teardrop */}
      <path d="M12 21.5c-4.2-5-7-8.6-7-12.3a7 7 0 1 1 14 0c0 1.9-.7 3.7-1.9 5.5" />
      {/* Magnifier circle inside the pin head */}
      <circle cx="11" cy="9.2" r="2.8" />
      {/* Magnifier handle, continuing out of the pin */}
      <path d="m13.1 11.3 2.4 2.4" />
    </svg>
  );

  if (variant === 'glyph') {
    return React.cloneElement(Glyph, { className: cn('text-foreground', className) });
  }

  return (
    <span
      className={cn(
        'inline-flex items-center justify-center rounded-[0.55rem]',
        'bg-foreground text-background shadow-elev-sm',
        'ring-1 ring-foreground/10',
        size,
        className,
      )}
    >
      {React.cloneElement(Glyph, { className: 'h-[62%] w-[62%]' })}
    </span>
  );
}
