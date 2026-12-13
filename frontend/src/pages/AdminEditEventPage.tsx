import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { ErrorState } from '../components/ErrorState.tsx';
import { LoadingState } from '../components/LoadingState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { EventForm } from '../features/admin/EventForm.tsx';
import { useUpdateEventMutation } from '../hooks/useAdminEvents.ts';
import { useEventQuery } from '../hooks/useEvents.ts';
import { UpdateEventRequest } from '../types/event.ts';

export function AdminEditEventPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { data: event, isLoading, isFetching, isError, error, refetch } = useEventQuery(id);
  const mutation = useUpdateEventMutation(id);

  if (!id) {
    return (
      <PageContainer title="Edit Event">
        <ErrorState title="Invalid event" message="No event identifier was provided." />
      </PageContainer>
    );
  }

  const handleSubmit = (data: UpdateEventRequest) => {
    mutation.mutate(data, {
      onSuccess: (updated) => {
        navigate('/admin', {
          replace: true,
          state: { feedback: `Event "${updated.name}" updated successfully.` },
        });
      },
    });
  };

  return (
    <PageContainer
      title="Edit Event"
      description="Update event details, schedule, pricing, or available seats."
    >
      <div className="mb-4">
        <Link
          to="/admin"
          className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          &larr; Back to Admin Dashboard
        </Link>
      </div>

      {isLoading || isFetching ? (
        <LoadingState variant="form" message="Loading event details..." />
      ) : isError || !event ? (
        <ErrorState
          title={error instanceof ApiError && error.status === 404 ? 'Event not found' : 'Unable to load event'}
          message={error instanceof Error ? error.message : 'Unable to load event details.'}
          onRetry={() => {
            void refetch();
          }}
        />
      ) : (
        <EventForm
          mode="edit"
          initialEvent={event}
          isPending={mutation.isPending}
          error={mutation.error}
          onSubmit={handleSubmit}
          onCancel={() => navigate('/admin')}
        />
      )}
    </PageContainer>
  );
}
