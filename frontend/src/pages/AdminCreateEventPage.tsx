import { Link, useNavigate } from 'react-router-dom';
import { PageContainer } from '../components/PageContainer.tsx';
import { EventForm } from '../features/admin/EventForm.tsx';
import { useCreateEventMutation } from '../hooks/useAdminEvents.ts';
import { CreateEventRequest } from '../types/event.ts';

export function AdminCreateEventPage() {
  const navigate = useNavigate();
  const mutation = useCreateEventMutation();

  const handleSubmit = (data: CreateEventRequest) => {
    mutation.mutate(data, {
      onSuccess: (created) => {
        navigate('/admin', {
          replace: true,
          state: { feedback: `Event "${created.name}" created successfully.` },
        });
      },
    });
  };

  return (
    <PageContainer
      title="Create Event"
      description="Publish a new event with schedule, pricing, and ticket capacity."
    >
      <div className="mb-4">
        <Link
          to="/admin"
          className="text-sm font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          &larr; Back to Admin Dashboard
        </Link>
      </div>

      <EventForm
        mode="create"
        isPending={mutation.isPending}
        error={mutation.error}
        onSubmit={handleSubmit}
        onCancel={() => navigate('/admin')}
      />
    </PageContainer>
  );
}
