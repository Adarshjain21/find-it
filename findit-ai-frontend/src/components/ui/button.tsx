import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/cn';

const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium',
    'transition-all duration-150 ease-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
    'disabled:pointer-events-none disabled:opacity-50',
    '[&_svg]:size-4 [&_svg]:shrink-0',
    'active:scale-[0.98]',
  ].join(' '),
  {
    variants: {
      variant: {
        default:
          'bg-accent text-accent-foreground shadow-elev-sm hover:bg-accent/90 hover:shadow-elev',
        gradient:
          'text-white shadow-elev [background-image:linear-gradient(135deg,hsl(var(--accent))_0%,hsl(var(--accent-2))_100%)] hover:shadow-elev-md hover:brightness-110',
        secondary:
          'bg-secondary text-secondary-foreground shadow-elev-sm hover:bg-secondary/80',
        outline:
          'border border-border bg-background text-foreground shadow-elev-sm hover:border-accent/40 hover:bg-accent-soft hover:text-accent',
        ghost: 'text-foreground hover:bg-accent-soft hover:text-accent',
        destructive:
          'bg-destructive text-destructive-foreground shadow-elev-sm hover:bg-destructive/90',
        link: 'text-accent underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-10 px-4',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-11 rounded-lg px-6 text-sm',
        xl: 'h-12 rounded-lg px-7 text-base',
        icon: 'h-10 w-10',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, asChild = false, ...props },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return <Comp ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />;
});

export { buttonVariants };
