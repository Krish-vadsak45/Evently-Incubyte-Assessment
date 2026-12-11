import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function MyBookingsPage() {
  return (
    <PageContainer title="My Bookings" description="View and manage your ticket reservations.">
      <Card>
        <p className="text-sm text-ink/70">Booking history will be implemented in Phase 8.</p>
      </Card>
    </PageContainer>
  );
}
