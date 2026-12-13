import { FormEvent, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ApiError } from '../../api/client.ts';
import { Badge } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { Input } from '../../components/Input.tsx';
import { useAuth } from '../../hooks/useAuth.ts';
import { useBookTicketsMutation } from '../../hooks/useBookings.ts';
import { Event } from '../../types/event.ts';
import { formatEventDateTime, formatINRFromPaise } from '../../utils/formatters.ts';

export interface BookingFormProps {
  event: Event;
}

function getBookingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return `${error.message}. Availability may have changed—please review updated seats and try again.`;
    }
    if (error.status === 401) {
      return 'Your session expired. Please sign in again to book tickets.';
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Unable to complete your booking. Please try again.';
}

export function BookingForm({ event }: BookingFormProps) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const mutation = useBookTicketsMutation(event.id);

  const [ticketsInput, setTicketsInput] = useState('1');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [nowMs] = useState(() => Date.now());

  const isPastEvent = new Date(event.dateTime).getTime() <= nowMs;
  const isSoldOut = event.seatsAvailable <= 0;

  if (mutation.isSuccess && mutation.data) {
    const { booking, event: confirmedEvent } = mutation.data;
    return (
      <Card title="Booking Confirmed" className="border-success/30 bg-success/5">
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-ink/70">Status</span>
            <Badge variant="success">{booking.status}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink/70">Booking ID</span>
            <span className="font-mono text-xs font-medium text-ink">{booking.id}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink/70">Event</span>
            <span className="font-medium text-ink">{confirmedEvent.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink/70">Tickets</span>
            <span className="font-medium tabular-nums text-ink">{booking.tickets}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-ink/70">Price per ticket</span>
            <span className="font-medium tabular-nums text-ink">
              {formatINRFromPaise(booking.ticketPriceAtBookingPaise)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-ink/10 pt-3">
            <span className="font-semibold text-ink">Total paid</span>
            <span className="text-base font-bold tabular-nums text-ink">
              {formatINRFromPaise(booking.totalPricePaise)}
            </span>
          </div>
          <p className="text-xs text-ink/70">
            {confirmedEvent.seatsAvailable} seats remaining for {formatEventDateTime(confirmedEvent.dateTime)}.
          </p>
          <div className="pt-2">
            <Link
              to="/bookings"
              className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              View My Bookings
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  if (!isAuthenticated) {
    return (
      <Card title="Book Tickets">
        <p className="text-sm text-ink/75">
          Please sign in to book tickets for this event.
        </p>
        <div className="mt-4">
          <Link
            to="/login"
            state={{ from: location }}
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Sign in
          </Link>
        </div>
      </Card>
    );
  }

  if (isPastEvent) {
    return (
      <Card title="Book Tickets">
        <p className="text-sm text-ink/75">
          Booking is closed because this event has already started or ended.
        </p>
      </Card>
    );
  }

  if (isSoldOut) {
    return (
      <Card title="Book Tickets">
        <p className="text-sm font-medium text-error">
          This event is currently sold out.
        </p>
      </Card>
    );
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mutation.isPending) {
      return;
    }

    const parsed = Number(ticketsInput);
    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      setValidationError('Please enter a whole number of at least 1 ticket.');
      return;
    }

    if (parsed > event.seatsAvailable) {
      setValidationError(`Only ${event.seatsAvailable} seats available.`);
      return;
    }

    setValidationError(null);
    mutation.mutate(parsed);
  };

  return (
    <Card title="Book Tickets" className="lg:sticky lg:top-24">
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Input
          id="booking-tickets"
          label="Number of tickets"
          type="number"
          min={1}
          max={event.seatsAvailable}
          maxLength={16}
          step={1}
          value={ticketsInput}
          error={validationError ?? undefined}
          helperText={`Maximum ${event.seatsAvailable} tickets available`}
          disabled={mutation.isPending}
          onChange={(e) => {
            mutation.reset();
            setTicketsInput(e.target.value);
            if (validationError) {
              setValidationError(null);
            }
          }}
        />

        {mutation.isError ? (
          <div
            role="alert"
            className="rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-xs text-error"
          >
            {getBookingErrorMessage(mutation.error)}
          </div>
        ) : null}

        <Button
          type="submit"
          variant="primary"
          isLoading={mutation.isPending}
          disabled={mutation.isPending}
          className="w-full"
        >
          Confirm Booking
        </Button>
      </form>
    </Card>
  );
}
