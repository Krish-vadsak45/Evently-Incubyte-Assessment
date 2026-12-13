import { ReactNode } from 'react';
import { cn } from '../lib/utils.ts';

export interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Card({ title, children, className = '' }: CardProps) {
  return (
    <div className={cn('surface-panel p-5 sm:p-6', className)}>
      {title ? <h2 className="mb-3 text-lg font-semibold text-ink">{title}</h2> : null}
      {children}
    </div>
  );
}
