import { ButtonHTMLAttributes } from 'react';
import { cva, VariantProps } from 'class-variance-authority';
import { LoaderCircle } from 'lucide-react';
import { cn } from '../lib/utils.ts';

const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-white shadow-sm hover:bg-primary-hover',
        secondary: 'bg-lime text-primary hover:bg-lime/80',
        outline: 'border border-ink/15 bg-white text-ink shadow-xs hover:border-ink/25 hover:bg-surface',
        ghost: 'text-ink hover:bg-surface',
        destructive: 'bg-error text-white shadow-sm hover:bg-error/90',
      },
      size: {
        default: 'min-h-10 px-4 py-2.5',
        sm: 'min-h-8 rounded-lg px-3 py-1.5 text-xs',
        lg: 'min-h-12 px-6 py-3',
        icon: 'size-10 p-0',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export type ButtonVariant = NonNullable<VariantProps<typeof buttonStyles>['variant']>;
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {
  isLoading?: boolean;
}

export function Button({
  variant = 'primary', size = 'default', isLoading = false, disabled, className, type = 'button', children, ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={Boolean(disabled || isLoading)}
      aria-busy={isLoading || undefined}
      className={cn(buttonStyles({ variant, size }), className)}
      {...props}
    >
      {isLoading ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
      {children}
    </button>
  );
}
