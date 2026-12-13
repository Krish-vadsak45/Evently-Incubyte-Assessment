import { EventCardSkeleton, BookingCardSkeleton, Skeleton } from './Skeleton.tsx';

export type LoadingVariant = 'generic' | 'events' | 'event-detail' | 'bookings' | 'admin' | 'form' | 'auth';

export interface LoadingStateProps {
  message?: string;
  variant?: LoadingVariant;
}

export function LoadingState({ message = 'Loading...', variant = 'generic' }: LoadingStateProps) {
  return (
    <section role="status" aria-live="polite" aria-busy="true" className="space-y-4">
      <span className="sr-only">{message}</span>

      {variant === 'events' ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => <EventCardSkeleton key={index} />)}
        </div>
      ) : null}

      {variant === 'bookings' ? (
        <div className="space-y-4">
          {Array.from({ length: 4 }, (_, index) => <BookingCardSkeleton key={index} />)}
        </div>
      ) : null}

      {variant === 'event-detail' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="space-y-5 rounded-2xl border border-ink/10 bg-white p-0 lg:col-span-2">
            <Skeleton className="h-48 rounded-b-none rounded-t-2xl" />
            <div className="space-y-4 p-6 sm:p-8">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
              <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-3">
                <Skeleton className="h-14" /><Skeleton className="h-14" /><Skeleton className="h-14" />
              </div>
            </div>
          </div>
          <Skeleton className="h-72 rounded-2xl" />
        </div>
      ) : null}

      {variant === 'admin' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" />
          </div>
          <Skeleton className="h-24 rounded-2xl" />
          <div className="space-y-3 rounded-2xl border border-ink/10 bg-white p-5">
            {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </div>
        </div>
      ) : null}

      {variant === 'form' || variant === 'auth' ? (
        <div className="mx-auto w-full max-w-3xl space-y-5 rounded-2xl border border-ink/10 bg-white p-6 sm:p-8">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {Array.from({ length: variant === 'auth' ? 3 : 6 }, (_, index) => (
              <div key={index} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-11 w-full rounded-xl" /></div>
            ))}
          </div>
          {variant === 'form' ? <Skeleton className="h-28 w-full rounded-xl" /> : null}
          <Skeleton className="h-11 w-36 rounded-xl" />
        </div>
      ) : null}

      {variant === 'generic' ? (
        <div className="space-y-3 rounded-2xl border border-ink/10 bg-white p-6">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : null}
    </section>
  );
}
