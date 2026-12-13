import { HTMLAttributes } from 'react';
import { cn } from '../lib/utils.ts';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-lg bg-ink/8 motion-reduce:animate-none', className)}
      {...props}
    />
  );
}

export function EventCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink/10 bg-white">
      <Skeleton className="h-40 rounded-none" />
      <div className="space-y-3 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-6 w-20 rounded-full" />
        </div>
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-2/3" />
        <div className="flex items-end justify-between border-t border-ink/10 pt-5">
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function BookingCardSkeleton() {
  return (
    <div className="rounded-2xl border border-ink/10 border-l-4 border-l-lime bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-5 sm:flex-row">
        <div className="w-full space-y-3">
          <div className="flex gap-2"><Skeleton className="h-6 w-24 rounded-full" /><Skeleton className="h-6 w-20 rounded-full" /></div>
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </div>
        <div className="flex w-full flex-col gap-3 border-t border-ink/10 pt-4 sm:w-44 sm:items-end sm:border-0 sm:pt-0">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-7 w-24" />
          <Skeleton className="h-10 w-36" />
        </div>
      </div>
    </div>
  );
}
