import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/LoadingState.tsx';
import { useAuth } from '../hooks/useAuth.ts';

export function AdminRoute() {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState variant="auth" message="Checking administrator permissions..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (!isAdmin) {
    return (
      <div
        role="alert"
        className="mx-auto my-12 max-w-md rounded-xl border border-error/30 bg-error/5 p-6 text-center text-ink"
      >
        <h2 className="text-lg font-semibold text-error">Access Denied</h2>
        <p className="mt-2 text-sm">You do not have administrator permissions to view this page.</p>
      </div>
    );
  }

  return <Outlet />;
}
