import { Link } from 'react-router-dom';
import { EmptyState } from '../components/EmptyState.tsx';
import { PageContainer } from '../components/PageContainer.tsx';

export function NotFoundPage() {
  return (
    <PageContainer title="Page Not Found">
      <EmptyState
        title="We could not find that page"
        description="The page you requested does not exist or may have moved."
        action={
          <Link
            to="/events"
            className="inline-flex items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Back to Events
          </Link>
        }
      />
    </PageContainer>
  );
}
