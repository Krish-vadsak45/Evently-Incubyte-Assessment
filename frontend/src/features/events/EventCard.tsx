import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.tsx';
import { Card } from '../../components/Card.tsx';
import { Event } from '../../types/event.ts';
import { formatEventDateTime, formatINRFromPaise } from '../../utils/formatters.ts';

export interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;

  return (
    <Card className="flex h-full flex-col justify-between transition-shadow hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge variant="primary">{event.category}</Badge>
          <Badge variant={isSoldOut ? 'error' : 'success'}>
            {isSoldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </Badge>
        </div>

        <h2 className="mt-3 text-lg font-semibold text-ink">{event.name}</h2>
        <p className="mt-1 text-sm text-ink/70">{event.venue}</p>
        <p className="mt-1 text-xs text-ink/60">{formatEventDateTime(event.dateTime)}</p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-ink/10 pt-4">
        <span className="text-base font-bold tabular-nums text-ink">
          {formatINRFromPaise(event.ticketPricePaise)}
        </span>
        <Link
          to={`/events/${event.id}`}
          className="inline-flex items-center rounded-lg bg-primary px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          View Details
        </Link>
      </div>
    </Card>
  );
}
