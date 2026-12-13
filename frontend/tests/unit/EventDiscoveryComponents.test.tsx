import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Badge } from '../../src/components/Badge.js';
import { ErrorState } from '../../src/components/ErrorState.js';
import { Pagination } from '../../src/components/Pagination.js';
import { EventCard } from '../../src/features/events/EventCard.js';
import { EventFiltersBar } from '../../src/features/events/EventFiltersBar.js';
import { chooseSelectOption } from '../helpers/select.js';
import { Event } from '../../src/types/event.js';

const sampleEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-CONCERT-1',
  name: 'Indie Music Night',
  description: 'Live indie bands performing under the stars.',
  venue: 'Bengaluru Arena',
  category: 'concert',
  dateTime: '2027-08-20T14:30:00.000Z',
  ticketPrice: 799.5,
  ticketPricePaise: 79950,
  seatsAvailable: 42,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('Event Discovery Shared & Feature Components (Unit)', () => {
  it('renders Badge, ErrorState with retry action, and Pagination from backend metadata', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    const onPageChange = vi.fn();

    render(
      <div>
        <Badge variant="success">Confirmed</Badge>
        <ErrorState title="Could not load events" message="Network timeout" onRetry={onRetry} />
        <Pagination
          pagination={{
            page: 2,
            limit: 9,
            totalItems: 25,
            totalPages: 3,
            hasPrevPage: true,
            hasNextPage: true,
          }}
          onPageChange={onPageChange}
        />
      </div>,
    );

    expect(screen.getByText('Confirmed')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Network timeout');

    await user.click(screen.getByRole('button', { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    expect(screen.getByText(/page 2 of 3/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /previous/i }));
    expect(onPageChange).toHaveBeenCalledWith(1);
    await user.click(screen.getByRole('button', { name: /next/i }));
    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('renders EventCard with details, formatted INR price, seats, and link to /events/:id', () => {
    render(
      <MemoryRouter>
        <EventCard event={sampleEvent} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Indie Music Night' })).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText('Bengaluru Arena')).toBeInTheDocument();
    expect(screen.getByText('₹799.50')).toBeInTheDocument();
    expect(screen.getByText(/42 left/i)).toBeInTheDocument();

    const link = screen.getByRole('link', { name: /details/i });
    expect(link).toHaveAttribute('href', '/events/evt-1');
  });

  it('renders EventFiltersBar controls with accessible labels and invokes filter/reset handlers', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onFilterChange = vi.fn();
    const onReset = vi.fn();

    render(
      <EventFiltersBar
        searchInput=""
        category=""
        minPrice=""
        maxPrice=""
        startDate=""
        endDate=""
        sortBy="dateTime"
        sortOrder="asc"
        hasActiveFilters={true}
        onSearchChange={onSearchChange}
        onFilterChange={onFilterChange}
        onReset={onReset}
      />,
    );

    await user.type(screen.getByLabelText(/search events/i), 'a');
    expect(onSearchChange).toHaveBeenCalledWith('a');

    await chooseSelectOption(user, /category/i, /conference/i);
    expect(onFilterChange).toHaveBeenCalledWith('category', 'conference');

    await chooseSelectOption(user, /sort by/i, /ticket price/i);
    expect(onFilterChange).toHaveBeenCalledWith('sortBy', 'ticketPrice');

    await chooseSelectOption(user, /order/i, /descending/i);
    expect(onFilterChange).toHaveBeenCalledWith('sortOrder', 'desc');

    await user.click(screen.getByRole('button', { name: /reset filters/i }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });
});
