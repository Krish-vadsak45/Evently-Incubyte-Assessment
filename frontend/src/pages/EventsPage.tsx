import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '../components/Button.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { Pagination } from '../components/Pagination.tsx';
import { EventCard } from '../features/events/EventCard.tsx';
import { EventFiltersBar, FilterFieldName } from '../features/events/EventFiltersBar.tsx';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import { useEventsQuery } from '../hooks/useEvents.ts';
import {
  EventCategory,
  EventSearchQuery,
  EventSortField,
  SortOrder,
} from '../types/event.ts';

const VALID_CATEGORIES = new Set<EventCategory>([
  'concert',
  'conference',
  'sports',
  'theatre',
  'workshop',
  'other',
]);
const VALID_SORT_FIELDS = new Set<EventSortField>([
  'dateTime',
  'ticketPrice',
  'name',
  'createdAt',
]);
const VALID_SORT_ORDERS = new Set<SortOrder>(['asc', 'desc']);
const DEFAULT_LIMIT = 9;

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

function parseOptionalPrice(raw: string | null): number | undefined {
  if (!raw || raw.trim() === '') return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export function EventsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQ = searchParams.get('q') ?? '';
  const rawCategory = searchParams.get('category') ?? '';
  const category = VALID_CATEGORIES.has(rawCategory as EventCategory)
    ? (rawCategory as EventCategory)
    : undefined;
  const minPriceStr = searchParams.get('minPrice') ?? '';
  const maxPriceStr = searchParams.get('maxPrice') ?? '';
  const startDate = searchParams.get('startDate') ?? '';
  const endDate = searchParams.get('endDate') ?? '';

  const rawSortBy = searchParams.get('sortBy') ?? '';
  const sortBy: EventSortField = VALID_SORT_FIELDS.has(rawSortBy as EventSortField)
    ? (rawSortBy as EventSortField)
    : 'dateTime';

  const rawSortOrder = searchParams.get('sortOrder') ?? '';
  const sortOrder: SortOrder = VALID_SORT_ORDERS.has(rawSortOrder as SortOrder)
    ? (rawSortOrder as SortOrder)
    : 'asc';

  const page = parsePositiveInt(searchParams.get('page'), 1);
  const limit = Math.min(100, parsePositiveInt(searchParams.get('limit'), DEFAULT_LIMIT));

  const [prevUrlQ, setPrevUrlQ] = useState(urlQ);
  const [searchDraft, setSearchDraft] = useState(urlQ);
  if (urlQ !== prevUrlQ) {
    setPrevUrlQ(urlQ);
    setSearchDraft(urlQ);
  }

  const debouncedSearch = useDebouncedValue(searchDraft, 350);

  useEffect(() => {
    const trimmedDraft = searchDraft.trim();
    const trimmedDebounced = debouncedSearch.trim();
    if (trimmedDebounced !== trimmedDraft || trimmedDebounced === urlQ.trim()) {
      return;
    }

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (trimmedDebounced) {
        next.set('q', trimmedDebounced);
      } else {
        next.delete('q');
      }
      next.set('page', '1');
      return next;
    });
  }, [debouncedSearch, searchDraft, urlQ, setSearchParams]);

  const queryParams = useMemo<EventSearchQuery>(
    () => ({
      q: urlQ.trim() || undefined,
      category,
      minPrice: parseOptionalPrice(minPriceStr),
      maxPrice: parseOptionalPrice(maxPriceStr),
      startDate: startDate || undefined,
      endDate: endDate || undefined,
      sortBy,
      sortOrder,
      page,
      limit,
    }),
    [urlQ, category, minPriceStr, maxPriceStr, startDate, endDate, sortBy, sortOrder, page, limit],
  );

  const hasActiveFilters = Boolean(
    urlQ.trim() ||
      category ||
      minPriceStr ||
      maxPriceStr ||
      startDate ||
      endDate ||
      sortBy !== 'dateTime' ||
      sortOrder !== 'asc',
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useEventsQuery(queryParams);

  const handleFilterChange = (field: FilterFieldName, value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value.trim()) {
        next.set(field, value.trim());
      } else {
        next.delete(field);
      }
      next.set('page', '1');
      return next;
    });
  };

  const handlePageChange = (nextPage: number) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('page', String(nextPage));
      return next;
    });
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    setSearchParams(new URLSearchParams());
  };

  const errorMessage =
    error instanceof Error ? error.message : 'Failed to load upcoming events.';

  return (
    <PageContainer
      title="Discover Upcoming Events"
      description="Browse concerts, conferences, workshops, and live experiences across India."
    >
      <div className="space-y-6">
        <EventFiltersBar
          searchInput={searchDraft}
          category={category ?? ''}
          minPrice={minPriceStr}
          maxPrice={maxPriceStr}
          startDate={startDate}
          endDate={endDate}
          sortBy={sortBy}
          sortOrder={sortOrder}
          hasActiveFilters={hasActiveFilters}
          onSearchChange={setSearchDraft}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {isFetching && !isLoading ? (
          <p className="text-xs font-medium text-primary" aria-live="polite">
            Updating results...
          </p>
        ) : null}

        {isLoading ? (
          <LoadingState message="Loading upcoming events..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load events"
            message={errorMessage}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : !data || data.events.length === 0 ? (
          <EmptyState
            title="No upcoming events found"
            description="Try adjusting your search keywords, category, price range, or dates."
            action={
              hasActiveFilters ? (
                <Button variant="outline" onClick={handleResetFilters}>
                  Reset filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.events.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            <Pagination pagination={data.pagination} onPageChange={handlePageChange} />
          </>
        )}
      </div>
    </PageContainer>
  );
}
