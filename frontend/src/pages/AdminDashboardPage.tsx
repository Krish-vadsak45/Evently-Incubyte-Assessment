import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Button } from '../components/Button.tsx';
import { Card } from '../components/Card.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { Input } from '../components/Input.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { Pagination } from '../components/Pagination.tsx';
import { AddSeatsModal } from '../features/admin/AddSeatsModal.tsx';
import { AdminEventsTable } from '../features/admin/AdminEventsTable.tsx';
import {
  useAddSeatsMutation,
  useAdminEventMetricsQuery,
  useAdminEventsQuery,
  useDeleteEventMutation,
} from '../hooks/useAdminEvents.ts';
import { useDebouncedValue } from '../hooks/useDebouncedValue.ts';
import {
  Event,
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
const DEFAULT_LIMIT = 10;

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

function getActionErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function AdminDashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const routeFeedback = (location.state as { feedback?: string } | null)?.feedback ?? null;
  const [deleteTarget, setDeleteTarget] = useState<Event | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [addSeatsTarget, setAddSeatsTarget] = useState<Event | null>(null);
  const [addSeatsError, setAddSeatsError] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(routeFeedback);

  const urlQ = searchParams.get('q') ?? '';
  const rawCategory = searchParams.get('category') ?? '';
  const category = VALID_CATEGORIES.has(rawCategory as EventCategory)
    ? (rawCategory as EventCategory)
    : undefined;
  const includePast = searchParams.get('includePast') !== 'false';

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
      includePast,
      sortBy,
      sortOrder,
      page,
      limit,
    }),
    [urlQ, category, includePast, sortBy, sortOrder, page, limit],
  );

  const metrics = useAdminEventMetricsQuery();
  const { data, isLoading, isFetching, isError, error, refetch } =
    useAdminEventsQuery(queryParams);
  const deleteMutation = useDeleteEventMutation();
  const addSeatsMutation = useAddSeatsMutation();

  const updateParam = (key: string, value: string | null) => {
    setFeedbackMessage(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value === null || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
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
    setFeedbackMessage(null);
    setSearchParams(new URLSearchParams());
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget || deleteMutation.isPending) {
      return;
    }
    setDeleteError(null);
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => {
        const deletedName = deleteTarget.name;
        setDeleteTarget(null);
        setFeedbackMessage(`Event "${deletedName}" deleted successfully.`);
      },
      onError: (err) => {
        setDeleteError(getActionErrorMessage(err, 'Unable to delete event.'));
      },
    });
  };

  const handleConfirmAddSeats = (seats: number) => {
    if (!addSeatsTarget || addSeatsMutation.isPending) {
      return;
    }
    setAddSeatsError(null);
    addSeatsMutation.mutate(
      { eventId: addSeatsTarget.id, seats },
      {
        onSuccess: (updated) => {
          setAddSeatsTarget(null);
          setFeedbackMessage(
            `Added ${seats} seats to "${updated.name}". Updated seats: ${updated.seatsAvailable}.`,
          );
        },
        onError: (err) => {
          setAddSeatsError(getActionErrorMessage(err, 'Unable to add seats.'));
        },
      },
    );
  };

  const listErrorMessage = error instanceof Error ? error.message : 'Unable to load events.';

  return (
    <PageContainer
      title="Admin Dashboard"
      description="Monitor event inventory, inspect past and upcoming schedules, and manage seat availability."
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <Link
            to="/admin/events/new"
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Create Event
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-ink/60">Total Events</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {metrics.isLoading
                ? '...'
                : metrics.totalError || metrics.totalEvents === undefined
                  ? 'Unavailable'
                  : metrics.totalEvents}
            </p>
          </Card>

          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-ink/60">
              Upcoming Events
            </p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {metrics.isLoading
                ? '...'
                : metrics.upcomingError || metrics.upcomingEvents === undefined
                  ? 'Unavailable'
                  : metrics.upcomingEvents}
            </p>
          </Card>

          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-ink/60">Past Events</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-ink">
              {metrics.isLoading
                ? '...'
                : metrics.isError || metrics.pastEvents === undefined
                  ? 'Unavailable'
                  : metrics.pastEvents}
            </p>
          </Card>
        </div>

        <div className="rounded-xl border border-ink/10 bg-white p-4 shadow-xs sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Input
              id="admin-events-search"
              label="Search events"
              type="search"
              placeholder="Search by name or venue..."
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="admin-events-category" className="text-sm font-medium text-ink">
                Category
              </label>
              <select
                id="admin-events-category"
                value={category ?? ''}
                onChange={(e) => updateParam('category', e.target.value)}
                className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                <option value="">All categories</option>
                <option value="concert">Concert</option>
                <option value="conference">Conference</option>
                <option value="sports">Sports</option>
                <option value="theatre">Theatre</option>
                <option value="workshop">Workshop</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-events-sort-by" className="text-sm font-medium text-ink">
                  Sort by
                </label>
                <select
                  id="admin-events-sort-by"
                  value={sortBy}
                  onChange={(e) => updateParam('sortBy', e.target.value)}
                  className="w-full rounded-lg border border-ink/20 bg-white px-2.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
                >
                  <option value="dateTime">Date &amp; time</option>
                  <option value="ticketPrice">Ticket price</option>
                  <option value="name">Event name</option>
                  <option value="createdAt">Created time</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="admin-events-sort-order" className="text-sm font-medium text-ink">
                  Order
                </label>
                <select
                  id="admin-events-sort-order"
                  value={sortOrder}
                  onChange={(e) => updateParam('sortOrder', e.target.value)}
                  className="w-full rounded-lg border border-ink/20 bg-white px-2.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            </div>

            <div className="flex items-end justify-between gap-2 pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input
                  type="checkbox"
                  checked={includePast}
                  onChange={(e) => updateParam('includePast', e.target.checked ? 'true' : 'false')}
                  className="h-4 w-4 rounded border-ink/30 text-primary focus:ring-primary"
                />
                Include past events
              </label>

              <Button variant="outline" onClick={handleResetFilters}>
                Reset
              </Button>
            </div>
          </div>
        </div>

        {feedbackMessage ? (
          <div
            role="status"
            className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
          >
            {feedbackMessage}
          </div>
        ) : null}

        {isFetching && !isLoading ? (
          <p className="text-xs font-medium text-primary" aria-live="polite">
            Updating events...
          </p>
        ) : null}

        {isLoading ? (
          <LoadingState message="Loading admin events..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load admin events"
            message={listErrorMessage}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : !data || data.events.length === 0 ? (
          <EmptyState
            title="No events found"
            description="Adjust your search, category, or past-events filter."
            action={
              <Button variant="outline" onClick={handleResetFilters}>
                Reset filters
              </Button>
            }
          />
        ) : (
          <>
            <AdminEventsTable
              events={data.events}
              onAddSeats={(evt) => {
                setAddSeatsError(null);
                setFeedbackMessage(null);
                setAddSeatsTarget(evt);
              }}
              onDelete={(evt) => {
                setDeleteError(null);
                setFeedbackMessage(null);
                setDeleteTarget(evt);
              }}
            />
            <Pagination pagination={data.pagination} onPageChange={handlePageChange} />
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Delete event?"
        description="Deleting an event permanently removes it if no booking history exists."
        confirmLabel="Confirm Delete"
        pendingLabel="Deleting..."
        cancelLabel="Keep Event"
        isPending={deleteMutation.isPending}
        errorMessage={deleteError}
        onConfirm={handleConfirmDelete}
        onClose={() => {
          if (!deleteMutation.isPending) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
      >
        {deleteTarget ? (
          <div>
            <p className="font-medium text-ink">{deleteTarget.name}</p>
            <p className="font-mono text-xs text-ink/70">{deleteTarget.eventCode}</p>
          </div>
        ) : null}
      </ConfirmModal>

      <AddSeatsModal
        event={addSeatsTarget}
        isPending={addSeatsMutation.isPending}
        errorMessage={addSeatsError}
        onSubmit={handleConfirmAddSeats}
        onClose={() => {
          if (!addSeatsMutation.isPending) {
            setAddSeatsTarget(null);
            setAddSeatsError(null);
          }
        }}
      />
    </PageContainer>
  );
}
