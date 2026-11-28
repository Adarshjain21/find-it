import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-accent text-accent-foreground ring-transparent',
        soft: 'bg-accent-soft text-accent ring-accent/20',
        secondary: 'bg-secondary text-secondary-foreground ring-transparent',
        outline: 'bg-transparent text-foreground ring-border',
        destructive: 'bg-destructive/10 text-destructive ring-destructive/25',
        success: 'bg-success/10 text-success ring-success/25',
        warning: 'bg-warning/15 text-warning-foreground ring-warning/35 dark:bg-warning/20 dark:text-warning dark:ring-warning/40',
        info: 'bg-info/10 text-info ring-info/25',
        muted: 'bg-muted text-muted-foreground ring-transparent',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
