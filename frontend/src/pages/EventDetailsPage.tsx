import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Badge } from '../components/Badge.tsx';
import { Card } from '../components/Card.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { BookingForm } from '../features/bookings/BookingForm.tsx';
import { useEventQuery } from '../hooks/useEvents.ts';
import { formatEventDateTime, formatINRFromPaise } from '../utils/formatters.ts';

export function EventDetailsPage() {
  const { id } = useParams();
  const [nowMs] = useState(() => Date.now());
  const { data: event, isLoading, isError, error, refetch } = useEventQuery(id);

  if (!id) {
    return (
      <PageContainer title="Event Details">
        <ErrorState title="Invalid event" message="No event identifier was provided." />
      </PageContainer>
    );
  }

  if (isLoading) {
    return (
      <PageContainer>
        <LoadingState variant="event-detail" message="Loading event details..." />
      </PageContainer>
    );
  }

  if (isError || !event) {
    const isNotFound = error instanceof ApiError && error.status === 404;
    const message = error instanceof Error ? error.message : 'Unable to load event details.';

    return (
      <PageContainer title="Event Details">
        <div className="space-y-4">
          <ErrorState
            title={isNotFound ? 'Event not found' : 'Unable to load event'}
            message={message}
            onRetry={() => {
              void refetch();
            }}
          />
          <div>
            <Link
              to="/events"
              className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Back to Events
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  const isPastEvent = new Date(event.dateTime).getTime() <= nowMs;
  const isSoldOut = event.seatsAvailable <= 0;

  return (
    <PageContainer>
      <div className="mb-4">
        <Link
          to="/events"
          className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          &larr; Back to Events
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card className="overflow-hidden p-0">
            <div className="event-art relative overflow-hidden px-6 py-7 text-white sm:px-8 sm:py-9">
              <div className="relative z-10 flex flex-wrap items-center gap-2">
              <Badge variant="primary">{event.category}</Badge>
              {isPastEvent ? (
                <Badge variant="warning">Past event</Badge>
              ) : isSoldOut ? (
                <Badge variant="error">Sold out</Badge>
              ) : (
                <Badge variant="success">{event.seatsAvailable} seats left</Badge>
              )}
              <span className="ml-auto rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] text-white/70 ring-1 ring-inset ring-white/15">{event.eventCode}</span>
              </div>
              <h1 className="relative z-10 mt-6 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">
                {event.name}
              </h1>
              <p className="relative z-10 mt-2 text-sm text-white/70">{event.venue}</p>
            </div>
            <div className="p-6 sm:p-8">
              <p className="whitespace-pre-line text-sm leading-7 text-ink/75">
                {event.description}
              </p>

            <dl className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">Venue</dt>
                <dd className="mt-1 text-sm font-medium text-ink">{event.venue}</dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
                  Date &amp; Time
                </dt>
                <dd className="mt-1 text-sm font-medium text-ink">
                  {formatEventDateTime(event.dateTime)}
                </dd>
              </div>
              <div>
                <dt className="text-[10px] font-bold uppercase tracking-[0.15em] text-muted">
                  Ticket Price
                </dt>
                <dd className="mt-1 text-base font-bold tabular-nums text-ink">
                  {formatINRFromPaise(event.ticketPricePaise)}
                </dd>
              </div>
            </dl>
            </div>
          </Card>
        </div>

        <div>
          <BookingForm event={event} />
        </div>
      </div>
    </PageContainer>
  );
}
