import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function RegisterPage() {
  return (
    <PageContainer title="Create Account" description="Register to book event tickets.">
      <Card className="max-w-md">
        <p className="text-sm text-ink/70">Registration form will be implemented in Phase 8.</p>
      </Card>
    </PageContainer>
  );
}
