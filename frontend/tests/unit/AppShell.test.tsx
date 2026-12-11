import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as useAuthModule from '../../src/hooks/useAuth.js';
import { AppShell } from '../../src/layouts/AppShell.js';

describe('AppShell & Navigation (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function renderShell(initialPath = '/bookings') {
    return render(
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/events" element={<div>Events Content</div>} />
            <Route path="/bookings" element={<div>Bookings Content</div>} />
            <Route path="/admin" element={<div>Admin Content</div>} />
            <Route path="/login" element={<div>Login Content</div>} />
            <Route path="/register" element={<div>Register Content</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
  }

  it('renders public navigation links when unauthenticated', () => {
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: null,
      token: null,
      isAuthenticated: false,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    renderShell('/events');

    expect(screen.getByRole('link', { name: 'Evently' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Login' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Register' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'My Bookings' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Logout' })).not.toBeInTheDocument();
  });

  it('renders user navigation links and handles logout to public route', async () => {
    const user = userEvent.setup();
    const logout = vi.fn();

    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: {
        id: 'u1',
        name: 'Regular User',
        email: 'user@evently.test',
        role: 'user',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      token: 'user-token',
      isAuthenticated: true,
      isAdmin: false,
      isLoading: false,
      loginSession: vi.fn(),
      logout,
    });

    renderShell('/bookings');

    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'My Bookings' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin Dashboard' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Login' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(logout).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Events Content')).toBeInTheDocument();
  });

  it('renders Admin Dashboard link for admin users and supports mobile menu toggle', async () => {
    const user = userEvent.setup();
    vi.spyOn(useAuthModule, 'useAuth').mockReturnValue({
      user: {
        id: 'a1',
        name: 'Admin User',
        email: 'admin@evently.test',
        role: 'admin',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      token: 'admin-token',
      isAuthenticated: true,
      isAdmin: true,
      isLoading: false,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });

    renderShell('/events');

    expect(screen.getByRole('link', { name: 'Admin Dashboard' })).toBeInTheDocument();

    const menuToggle = screen.getByRole('button', { name: /toggle navigation menu/i });
    expect(menuToggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(menuToggle);
    expect(menuToggle).toHaveAttribute('aria-expanded', 'true');
  });
});
