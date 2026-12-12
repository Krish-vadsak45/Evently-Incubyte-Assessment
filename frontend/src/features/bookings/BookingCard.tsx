import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { BookingWithEvent } from '../../types/booking.ts';
import {
  formatEventDate,
  formatEventDateTime,
  formatINRFromPaise,
} from '../../utils/formatters.ts';

export interface BookingCardProps {
  booking: BookingWithEvent;
  onRequestCancel: (booking: BookingWithEvent) => void;
}

export function BookingCard({ booking, onRequestCancel }: BookingCardProps) {
  const isConfirmed = booking.status === 'confirmed';

  return (
    <Card>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={isConfirmed ? 'success' : 'neutral'}>{booking.status}</Badge>
            {booking.event ? (
              <Badge variant="primary">{booking.event.category}</Badge>
            ) : (
              <Badge variant="warning">Event unavailable</Badge>
            )}
            <span className="font-mono text-xs text-ink/55">{booking.id}</span>
          </div>

          {booking.event ? (
            <>
              <h2 className="text-lg font-semibold text-ink">
                <Link
                  to={`/events/${booking.event.id}`}
                  className="hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {booking.event.name}
                </Link>
              </h2>
              <p className="text-sm text-ink/70">
                {booking.event.venue} &middot; {formatEventDateTime(booking.event.dateTime)}
              </p>
            </>
          ) : (
            <h2 className="text-lg font-semibold text-ink/75">Event unavailable</h2>
          )}

          <p className="text-xs text-ink/60">
            Booked on {formatEventDate(booking.bookingDate)}
            {booking.cancelledAt ? ` · Cancelled on ${formatEventDate(booking.cancelledAt)}` : ''}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 border-t border-ink/10 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="text-xs text-ink/60">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'} &times;{' '}
              <span className="tabular-nums">
                {formatINRFromPaise(booking.ticketPriceAtBookingPaise)}
              </span>
            </p>
            <p className="text-lg font-bold tabular-nums text-ink">
              {formatINRFromPaise(booking.totalPricePaise)}
            </p>
          </div>

          {isConfirmed ? (
            <Button variant="outline" onClick={() => onRequestCancel(booking)}>
              Cancel Booking
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
