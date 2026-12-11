import { useParams } from 'react-router-dom';
import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function EventDetailsPage() {
  const { id } = useParams();

  return (
    <PageContainer title="Event Details" description="Review schedule, venue, and availability.">
      <Card>
        <p className="text-sm text-ink/70">
          Event details and ticket booking for <span className="font-mono">{id ?? 'event'}</span>{' '}
          will be implemented in Phase 8.
        </p>
      </Card>
    </PageContainer>
  );
}
