import { ReactNode } from 'react';
import { cva, VariantProps } from 'class-variance-authority';
import { cn } from '../lib/utils.ts';

const badgeStyles = cva('inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold capitalize tracking-wide', {
  variants: {
    variant: {
      neutral: 'bg-ink/8 text-ink/75 ring-1 ring-inset ring-ink/10',
      primary: 'bg-lime/45 text-primary ring-1 ring-inset ring-lime/70',
      success: 'bg-success/10 text-success ring-1 ring-inset ring-success/15',
      warning: 'bg-amber-accent/10 text-amber-accent ring-1 ring-inset ring-amber-accent/15',
      error: 'bg-error/10 text-error ring-1 ring-inset ring-error/15',
    },
  },
  defaultVariants: { variant: 'neutral' },
});

export type BadgeVariant = NonNullable<VariantProps<typeof badgeStyles>['variant']>;

export interface BadgeProps {
  variant?: BadgeVariant;
  children: ReactNode;
  className?: string;
}

export function Badge({ variant = 'neutral', children, className = '' }: BadgeProps) {
  return (
    <span className={cn(badgeStyles({ variant }), className)}>
      {children}
    </span>
  );
}
