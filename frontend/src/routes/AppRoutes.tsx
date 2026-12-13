import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/LoadingState.tsx';
import { useAuth } from '../hooks/useAuth.ts';
import { AppShell } from '../layouts/AppShell.tsx';
import { AdminCreateEventPage } from '../pages/AdminCreateEventPage.tsx';
import { AdminDashboardPage } from '../pages/AdminDashboardPage.tsx';
import { AdminEditEventPage } from '../pages/AdminEditEventPage.tsx';
import { EventDetailsPage } from '../pages/EventDetailsPage.tsx';
import { EventsPage } from '../pages/EventsPage.tsx';
import { LoginPage } from '../pages/LoginPage.tsx';
import { MyBookingsPage } from '../pages/MyBookingsPage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { RegisterPage } from '../pages/RegisterPage.tsx';
import { AdminRoute } from './AdminRoute.tsx';
import { ProtectedRoute } from './ProtectedRoute.tsx';

export function resolveSafeRedirect(state: unknown): string {
  if (typeof state !== 'object' || state === null || !('from' in state)) {
    return '/events';
  }
  const from = (state as { from?: unknown }).from;
  if (typeof from !== 'object' || from === null) {
    return '/events';
  }
  const { pathname, search } = from as { pathname?: unknown; search?: unknown };
  if (
    typeof pathname !== 'string' ||
    !pathname.startsWith('/') ||
    pathname.startsWith('//') ||
    pathname.includes('://') ||
    pathname.includes('\\') ||
    pathname === '/login' ||
    pathname === '/register'
  ) {
    return '/events';
  }
  const safeSearch = typeof search === 'string' && search.startsWith('?') ? search : '';
  return `${pathname}${safeSearch}`;
}

function GuestOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <LoadingState variant="auth" message="Checking your session..." />;
  }

  if (isAuthenticated) {
    return <Navigate to={resolveSafeRedirect(location.state)} replace />;
  }

  return <Outlet />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<Navigate to="/events" replace />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:id" element={<EventDetailsPage />} />

        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/bookings" element={<MyBookingsPage />} />
        </Route>

        <Route element={<AdminRoute />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/events/new" element={<AdminCreateEventPage />} />
          <Route path="/admin/events/:id/edit" element={<AdminEditEventPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
