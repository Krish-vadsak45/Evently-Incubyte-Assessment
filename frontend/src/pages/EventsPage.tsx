import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function EventsPage() {
  return (
    <PageContainer
      title="Upcoming Events"
      description="Discover and book tickets for upcoming live events."
    >
      <Card>
        <p className="text-sm text-ink/70">Event discovery will be available here in Phase 8.</p>
      </Card>
    </PageContainer>
  );
}
