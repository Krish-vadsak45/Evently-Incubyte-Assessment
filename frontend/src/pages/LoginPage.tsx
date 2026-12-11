import { Card } from '../components/Card.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function LoginPage() {
  return (
    <PageContainer title="Sign In" description="Access your Evently account.">
      <Card className="max-w-md">
        <p className="text-sm text-ink/70">Sign-in form will be implemented in Phase 8.</p>
      </Card>
    </PageContainer>
  );
}
