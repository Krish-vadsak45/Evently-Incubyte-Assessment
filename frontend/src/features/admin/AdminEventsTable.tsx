import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, BadgeVariant } from '../../components/Badge.tsx';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { Event } from '../../types/event.ts';
import { formatEventDateTime, formatINRFromPaise } from '../../utils/formatters.ts';

export interface AdminEventsTableProps {
  events: Event[];
  onAddSeats: (event: Event) => void;
  onDelete: (event: Event) => void;
}

function getEventStatus(
  event: Event,
  nowMs: number,
): { label: 'Upcoming' | 'Sold out' | 'Past'; variant: BadgeVariant } {
  if (new Date(event.dateTime).getTime() <= nowMs) {
    return { label: 'Past', variant: 'neutral' };
  }
  if (event.seatsAvailable <= 0) {
    return { label: 'Sold out', variant: 'error' };
  }
  return { label: 'Upcoming', variant: 'success' };
}

export function AdminEventsTable({ events, onAddSeats, onDelete }: AdminEventsTableProps) {
  const [nowMs] = useState(() => Date.now());

  return (
    <>
      <div className="hidden overflow-x-auto rounded-xl border border-ink/10 bg-white shadow-xs md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-ink/10 bg-surface text-xs font-semibold uppercase tracking-wide text-ink/70">
            <tr>
              <th className="px-4 py-3">Code</th>
              <th className="px-4 py-3">Event</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Date &amp; Time</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Seats</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {events.map((event) => {
              const status = getEventStatus(event, nowMs);
              return (
                <tr key={event.id} className="hover:bg-surface/60">
                  <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-ink/75">
                    {event.eventCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{event.name}</p>
                    <p className="text-xs text-ink/60">{event.venue}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge variant="primary">{event.category}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-ink/75">
                    {formatEventDateTime(event.dateTime)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums text-ink">
                    {formatINRFromPaise(event.ticketPricePaise)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 tabular-nums text-ink">
                    {event.seatsAvailable}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <Badge variant={status.variant}>{status.label}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        to={`/events/${event.id}`}
                        className="rounded-md px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        View
                      </Link>
                      <Link
                        to={`/admin/events/${event.id}/edit`}
                        className="rounded-md px-2.5 py-1.5 text-xs font-medium text-ink hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                      >
                        Edit
                      </Link>
                      <Button variant="outline" onClick={() => onAddSeats(event)}>
                        Add Seats
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => onDelete(event)}
                        className="border-error/40 text-error hover:bg-error/10"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-4 md:hidden">
        {events.map((event) => {
          const status = getEventStatus(event, nowMs);
          return (
            <Card key={event.id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-ink/70">{event.eventCode}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant="primary">{event.category}</Badge>
                  <Badge variant={status.variant}>{status.label}</Badge>
                </div>
              </div>
              <h3 className="mt-2 text-base font-semibold text-ink">{event.name}</h3>
              <p className="text-xs text-ink/70">
                {event.venue} &middot; {formatEventDateTime(event.dateTime)}
              </p>
              <div className="mt-3 flex items-center justify-between text-sm">
                <span className="font-bold tabular-nums text-ink">
                  {formatINRFromPaise(event.ticketPricePaise)}
                </span>
                <span className="tabular-nums text-ink/75">{event.seatsAvailable} seats</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
                <Link
                  to={`/events/${event.id}`}
                  className="inline-flex items-center rounded-lg border border-ink/20 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/10"
                >
                  View
                </Link>
                <Link
                  to={`/admin/events/${event.id}/edit`}
                  className="inline-flex items-center rounded-lg border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface"
                >
                  Edit
                </Link>
                <Button variant="outline" onClick={() => onAddSeats(event)}>
                  Add Seats
                </Button>
                <Button
                  variant="outline"
                  onClick={() => onDelete(event)}
                  className="border-error/40 text-error hover:bg-error/10"
                >
                  Delete
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
