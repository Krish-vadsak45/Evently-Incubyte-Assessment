import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, BadgeVariant } from '../../components/Badge.tsx';
import { Card } from '../../components/Card.tsx';
import { Button } from '../../components/Button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '../../components/ui/dropdown-menu.tsx';
import { Armchair, Eye, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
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

function EventActionsMenu({ event, onAddSeats, onDelete }: { event: Event; onAddSeats: (event: Event) => void; onDelete: (event: Event) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label={`Actions for ${event.name}`}><MoreHorizontal className="size-4" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild><Link to={`/events/${event.id}`}><Eye className="size-4 text-muted" />View event</Link></DropdownMenuItem>
        <DropdownMenuItem asChild><Link to={`/admin/events/${event.id}/edit`}><Pencil className="size-4 text-muted" />Edit event</Link></DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onAddSeats(event)}><Armchair className="size-4 text-muted" />Add seats</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => onDelete(event)} className="text-error focus:bg-error/5 focus:text-error"><Trash2 className="size-4" />Delete event</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AdminEventsTable({ events, onAddSeats, onDelete }: AdminEventsTableProps) {
  const [nowMs] = useState(() => Date.now());

  return (
    <>
      <div className="surface-panel hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-ink/10 bg-surface text-[10px] font-extrabold uppercase tracking-[0.14em] text-muted">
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
                <tr key={event.id} className="transition-colors hover:bg-lime/10">
                  <td className="whitespace-nowrap px-4 py-4 font-mono text-xs text-muted">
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
                    <EventActionsMenu event={event} onAddSeats={onAddSeats} onDelete={onDelete} />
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
              <div className="mt-4 flex justify-end border-t border-ink/10 pt-3">
                <EventActionsMenu event={event} onAddSeats={onAddSeats} onDelete={onDelete} />
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
