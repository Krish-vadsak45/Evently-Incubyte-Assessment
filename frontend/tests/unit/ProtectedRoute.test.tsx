import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { ProtectedRoute } from '../../src/routes/ProtectedRoute.js';

function LoginProbe() {
  const location = useLocation();
  const state = location.state as { from?: { pathname: string } } | null;
  return <div>Login Page (from: {state?.from?.pathname ?? 'none'})</div>;
}

describe('ProtectedRoute (Unit)', () => {
  it('renders loading state while authentication is hydrating', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      isLoading: true,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>My Bookings</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.queryByText('My Bookings')).not.toBeInTheDocument();
  });

  it('redirects unauthenticated users to /login while preserving destination', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>My Bookings</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Login Page (from: /bookings)')).toBeInTheDocument();
    expect(screen.queryByText('My Bookings')).not.toBeInTheDocument();
  });

  it('renders nested Outlet content for authenticated users', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u1',
        name: 'Regular User',
        email: 'user@evently.test',
        role: 'user',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      token: 'valid-token',
      isAuthenticated: true,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/bookings" element={<div>My Bookings</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('My Bookings')).toBeInTheDocument();
  });
});
