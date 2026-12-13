import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.tsx';
import { Event } from '../../types/event.ts';
import { formatEventDateTime, formatINRFromPaise } from '../../utils/formatters.ts';

export interface EventCardProps {
  event: Event;
}

export function EventCard({ event }: EventCardProps) {
  const isSoldOut = event.seatsAvailable <= 0;
  const eventDate = new Date(event.dateTime);
  const day = new Intl.DateTimeFormat('en', { day: '2-digit' }).format(eventDate);
  const month = new Intl.DateTimeFormat('en', { month: 'short' }).format(eventDate);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-ink/10 bg-white shadow-[0_10px_35px_-28px_rgba(20,23,21,0.45)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(20,23,21,0.42)]">
      <div className="event-art relative flex min-h-40 items-end justify-between overflow-hidden p-5">
        <div className="relative z-10 flex flex-col gap-3">
          <span className="w-fit rounded-full bg-white/12 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white ring-1 ring-inset ring-white/20 backdrop-blur">
            {event.category}
          </span>
          <p className="text-xs font-semibold tracking-wide text-white/70">LIVE · EVENTLY PICKS</p>
        </div>
        <div className="relative z-10 grid size-14 shrink-0 content-center rounded-2xl bg-lime text-center text-primary shadow-lg shadow-black/20">
          <span className="text-[10px] font-extrabold uppercase leading-none">{month}</span>
          <span className="mt-1 text-xl font-black leading-none">{day}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-extrabold leading-snug tracking-tight text-ink">{event.name}</h2>
          <Badge variant={isSoldOut ? 'error' : 'success'} className="shrink-0">
            {isSoldOut ? 'Sold out' : `${event.seatsAvailable} left`}
          </Badge>
        </div>
        <p className="mt-2 text-sm font-medium text-muted">{event.venue}</p>
        <p className="mt-1 text-xs text-muted">{formatEventDateTime(event.dateTime)}</p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-ink/10 pt-5 mt-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Tickets from</p>
            <span className="mt-1 block text-xl font-extrabold tabular-nums tracking-tight text-ink">
              {formatINRFromPaise(event.ticketPricePaise)}
            </span>
          </div>
          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Details <span aria-hidden="true" className="text-lime transition-transform group-hover:translate-x-0.5">↗</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
