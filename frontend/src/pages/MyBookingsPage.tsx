import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Button } from '../components/Button.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';
import { EmptyState } from '../components/EmptyState.tsx';
import { ErrorState } from '../components/ErrorState.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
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
  return Number.isInteger(parsed) && parsed >= 1 ? parsed : fallback;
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
        <div className="flex flex-col gap-3 rounded-xl border border-ink/10 bg-white p-4 shadow-xs sm:flex-row sm:items-end sm:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bookings-status" className="text-sm font-medium text-ink">
                Status
              </label>
              <select
                id="bookings-status"
                value={status ?? ''}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                <option value="">All bookings</option>
                <option value="confirmed">Confirmed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bookings-sort-by" className="text-sm font-medium text-ink">
                Sort by
              </label>
              <select
                id="bookings-sort-by"
                value={sortBy}
                onChange={(e) => handleSortChange('sortBy', e.target.value)}
                className="rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                <option value="bookingDate">Booking date</option>
                <option value="totalPrice">Total price</option>
                <option value="createdAt">Created time</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bookings-sort-order" className="text-sm font-medium text-ink">
                Order
              </label>
              <select
                id="bookings-sort-order"
                value={sortOrder}
                onChange={(e) => handleSortChange('sortOrder', e.target.value)}
                className="rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
              >
                <option value="desc">Newest / Highest first</option>
                <option value="asc">Oldest / Lowest first</option>
              </select>
            </div>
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

        {isLoading ? (
          <LoadingState message="Loading your bookings..." />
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
