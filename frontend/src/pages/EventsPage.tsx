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
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : fallback;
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

  const filterErrors: Partial<Record<FilterFieldName, string>> = {};
  const validatePrice = (value: string) => {
    if (!value.trim()) return true;
    const parsed = Number(value);
    return Number.isFinite(parsed) && parsed >= 0 && Number.isSafeInteger(Math.round(parsed * 100)) && Math.abs(parsed * 100 - Math.round(parsed * 100)) <= 1e-6;
  };
  if (!validatePrice(minPriceStr)) filterErrors.minPrice = 'Enter a non-negative price with at most two decimal places.';
  if (!validatePrice(maxPriceStr)) filterErrors.maxPrice = 'Enter a non-negative price with at most two decimal places.';
  if (filterErrors.minPrice || filterErrors.maxPrice) {
    const min = minPriceStr.trim() ? Number(minPriceStr) : undefined;
    const max = maxPriceStr.trim() ? Number(maxPriceStr) : undefined;
    if (min !== undefined && max !== undefined && Number.isFinite(min) && Number.isFinite(max) && min > max) {
      filterErrors.minPrice = 'Minimum price cannot exceed maximum price.';
    }
  }
  const isValidDateFilter = (value: string) => {
    if (!value) return true;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) return false;
    const date = new Date(0);
    date.setUTCFullYear(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return date.getUTCFullYear() === Number(match[1]) && date.getUTCMonth() === Number(match[2]) - 1 && date.getUTCDate() === Number(match[3]);
  };
  if (!isValidDateFilter(startDate)) filterErrors.startDate = 'Enter a valid calendar date.';
  if (!isValidDateFilter(endDate)) filterErrors.endDate = 'Enter a valid calendar date.';
  if (!filterErrors.startDate && !filterErrors.endDate && startDate && endDate && startDate > endDate) {
    filterErrors.startDate = 'Start date cannot be after end date.';
  }
  if (urlQ.length > 150) filterErrors.q = 'Search text must be 150 characters or fewer.';
  if (rawCategory && !VALID_CATEGORIES.has(rawCategory as EventCategory)) {
    filterErrors.category = 'Select a supported event category.';
  }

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

  const { data, isLoading, isFetching, isError, error, refetch } = useEventsQuery(
    queryParams,
    Object.keys(filterErrors).length === 0,
  );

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
    <PageContainer>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-lime/55 px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" /> The city is yours
            </p>
            <h1 className="max-w-3xl text-4xl font-extrabold tracking-[-0.045em] text-ink sm:text-5xl lg:text-6xl">
              Make room for <span className="text-primary/55">something</span> memorable.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Discover concerts, talks, sports, and live experiences worth leaving home for.
            </p>
          </div>
          <div className="hidden shrink-0 rounded-2xl bg-primary px-5 py-4 text-white shadow-lg sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/55">Find your</p>
            <p className="mt-1 text-lg font-bold">next good story <span className="text-lime">↗</span></p>
          </div>
        </div>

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
          validationErrors={filterErrors}
          onSearchChange={setSearchDraft}
          onFilterChange={handleFilterChange}
          onReset={handleResetFilters}
        />

        {!isLoading && !isFetching && !isError && data ? (
          <div className="flex items-center justify-between border-b border-ink/10 pb-3">
            <h2 className="text-lg font-bold tracking-tight">Upcoming events</h2>
            <p className="text-xs font-medium text-muted" aria-live="polite">
              {isFetching ? 'Updating…' : `${data.pagination.totalItems} experiences`}
            </p>
          </div>
        ) : null}

        {Object.keys(filterErrors).length > 0 ? (
          <ErrorState title="Check your filters" message="Correct the highlighted filter values to see matching events." />
        ) : isLoading || isFetching ? (
          <LoadingState variant="events" message="Loading upcoming events..." />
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
