import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Button } from '../components/Button.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { SelectField } from '../components/SelectField.tsx';
import { Pagination } from '../components/Pagination.tsx';
import { BookingCard } from '../features/bookings/BookingCard.tsx';
import { useCancelBookingMutation, useMyBookingsQuery } from '../hooks/useBookings.ts';
import {
  BookingSortField,
  BookingStatus,
  BookingWithEvent,
  ListMyBookingsQuery,
} from '../types/booking.ts';
import { SortOrder } from '../types/event.ts';

const VALID_STATUSES = new Set<BookingStatus>(['confirmed', 'cancelled']);
const VALID_SORT_FIELDS = new Set<BookingSortField>(['bookingDate', 'createdAt', 'totalPrice']);
const VALID_SORT_ORDERS = new Set<SortOrder>(['asc', 'desc']);
const DEFAULT_LIMIT = 10;

function parsePositiveInt(raw: string | null, fallback: number): number {
  if (!raw) return fallback;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : fallback;
}

function getCancellationErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return 'Your session expired. Please sign in again to cancel this booking.';
    }
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Unable to cancel booking. Please try again.';
}

export function MyBookingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedBooking, setSelectedBooking] = useState<BookingWithEvent | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cancelErrorMessage, setCancelErrorMessage] = useState<string | null>(null);

  const rawStatus = searchParams.get('status') ?? '';
  const status = VALID_STATUSES.has(rawStatus as BookingStatus)
    ? (rawStatus as BookingStatus)
    : undefined;

  const rawSortBy = searchParams.get('sortBy') ?? '';
  const sortBy: BookingSortField = VALID_SORT_FIELDS.has(rawSortBy as BookingSortField)
    ? (rawSortBy as BookingSortField)
    : 'bookingDate';

  const rawSortOrder = searchParams.get('sortOrder') ?? '';
  const sortOrder: SortOrder = VALID_SORT_ORDERS.has(rawSortOrder as SortOrder)
    ? (rawSortOrder as SortOrder)
    : 'desc';

  const page = parsePositiveInt(searchParams.get('page'), 1);
  const limit = Math.min(100, parsePositiveInt(searchParams.get('limit'), DEFAULT_LIMIT));

  const queryParams = useMemo<ListMyBookingsQuery>(
    () => ({
      page,
      limit,
      sortBy,
      sortOrder,
      status,
    }),
    [page, limit, sortBy, sortOrder, status],
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useMyBookingsQuery(queryParams);
  const cancelMutation = useCancelBookingMutation();

  const handleStatusChange = (nextStatus: string) => {
    setSuccessMessage(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nextStatus) {
        next.set('status', nextStatus);
      } else {
        next.delete('status');
      }
      next.set('page', '1');
      return next;
    });
  };

  const handleSortChange = (field: 'sortBy' | 'sortOrder', value: string) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set(field, value);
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

  const handleOpenCancelModal = (booking: BookingWithEvent) => {
    setCancelErrorMessage(null);
    setSuccessMessage(null);
    setSelectedBooking(booking);
  };

  const handleCloseCancelModal = () => {
    if (cancelMutation.isPending) {
      return;
    }
    setSelectedBooking(null);
    setCancelErrorMessage(null);
  };

  const handleConfirmCancel = () => {
    if (!selectedBooking || cancelMutation.isPending) {
      return;
    }
    setCancelErrorMessage(null);
    cancelMutation.mutate(selectedBooking.id, {
      onSuccess: () => {
        setSelectedBooking(null);
        setSuccessMessage('Booking cancelled successfully. Your seats have been released.');
      },
      onError: (err) => {
        setCancelErrorMessage(getCancellationErrorMessage(err));
      },
    });
  };

  const queryErrorMessage =
    error instanceof Error ? error.message : 'Unable to load your bookings.';

  return (
    <PageContainer
      title="My Bookings"
      description="Review your ticket reservations, historical price snapshots, and cancellations."
    >
      <div className="space-y-6">
        <div className="surface-panel flex flex-col gap-4 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5">
          <div className="mb-1 sm:hidden">
            <h2 className="text-sm font-bold text-ink">Filter reservations</h2>
            <p className="mt-0.5 text-xs text-muted">Keep track of upcoming and past plans.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <SelectField id="bookings-status" label="Status" value={status ?? ''} options={[{ value: '', label: 'All bookings' }, { value: 'confirmed', label: 'Confirmed' }, { value: 'cancelled', label: 'Cancelled' }]} onValueChange={handleStatusChange} />

            <SelectField id="bookings-sort-by" label="Sort by" value={sortBy} options={[{ value: 'bookingDate', label: 'Booking date' }, { value: 'totalPrice', label: 'Total price' }, { value: 'createdAt', label: 'Created time' }]} onValueChange={(value) => handleSortChange('sortBy', value)} />

            <SelectField id="bookings-sort-order" label="Order" value={sortOrder} options={[{ value: 'desc', label: 'Newest / Highest first' }, { value: 'asc', label: 'Oldest / Lowest first' }]} onValueChange={(value) => handleSortChange('sortOrder', value)} />
          </div>

          {isFetching && !isLoading ? (
            <p className="text-xs font-medium text-primary" aria-live="polite">
              Updating bookings...
            </p>
          ) : null}
        </div>

        {successMessage ? (
          <div
            role="status"
            className="rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm font-medium text-success"
          >
            {successMessage}
          </div>
        ) : null}

        {isLoading || isFetching ? (
          <LoadingState variant="bookings" message="Loading your bookings..." />
        ) : isError ? (
          <ErrorState
            title="Unable to load bookings"
            message={queryErrorMessage}
            onRetry={() => {
              void refetch();
            }}
          />
        ) : !data || data.bookings.length === 0 ? (
          status ? (
            <EmptyState
              title={`No ${status} bookings found`}
              description="Try switching the status filter to view all of your reservations."
              action={
                <Button variant="outline" onClick={() => handleStatusChange('')}>
                  Show all bookings
                </Button>
              }
            />
          ) : (
            <EmptyState
              title="You have no bookings yet"
              description="Explore upcoming events and reserve your tickets."
              action={
                <Link
                  to="/events"
                  className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Browse Events
                </Link>
              }
            />
          )
        ) : (
          <>
            <div className="space-y-4">
              {data.bookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  onRequestCancel={handleOpenCancelModal}
                />
              ))}
            </div>
            <Pagination pagination={data.pagination} onPageChange={handlePageChange} />
          </>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(selectedBooking)}
        title="Cancel booking?"
        description="Cancelling this booking restores your reserved seats to the event and cannot be undone."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={cancelMutation.isPending}
        errorMessage={cancelErrorMessage}
        onConfirm={handleConfirmCancel}
        onClose={handleCloseCancelModal}
      >
        {selectedBooking ? (
          <div className="space-y-1">
            <p className="font-medium text-ink">
              {selectedBooking.event?.name ?? 'Event unavailable'}
            </p>
            <p className="text-xs text-ink/70">
              {selectedBooking.tickets}{' '}
              {selectedBooking.tickets === 1 ? 'ticket' : 'tickets'}
            </p>
          </div>
        ) : null}
      </ConfirmModal>
    </PageContainer>
  );
}
