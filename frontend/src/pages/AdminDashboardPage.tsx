import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function AdminDashboardPage() {
  return (
    <PageContainer
      title="Admin Dashboard"
      description="Manage events, seat allocations, and schedules."
    >
      <Card>
        <p className="text-sm text-ink/70">Admin management tools will be implemented in Phase 9.</p>
      </Card>
    </PageContainer>
  );
}
