import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppProviders } from '../../src/App.js';
import { AUTH_STORAGE_KEY } from '../../src/contexts/AuthContext.js';
import { AppRoutes } from '../../src/routes/AppRoutes.js';

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createValidJwt(role: 'user' | 'admin'): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = encodeBase64Url(JSON.stringify({ sub: 'u1', role, exp }));
  return `${header}.${payload}.sig`;
}

function seedSession(role: 'user' | 'admin') {
  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      token: createValidJwt(role),
      user: {
        id: role === 'admin' ? 'a1' : 'u1',
        name: role === 'admin' ? 'Admin User' : 'Regular User',
        email: `${role}@evently.test`,
        role,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    }),
  );
}

describe('AppRoutes & Provider Composition (Unit)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  function renderAt(path: string) {
    return render(
      <MemoryRouter initialEntries={[path]}>
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </MemoryRouter>,
    );
  }

  it('redirects / to /events and renders public placeholder routes', () => {
    const { unmount } = renderAt('/');
    expect(screen.getByRole('heading', { name: /events/i })).toBeInTheDocument();
    unmount();

    const detail = renderAt('/events/evt-123');
    expect(screen.getByRole('heading', { name: /event details/i })).toBeInTheDocument();
    detail.unmount();

    const login = renderAt('/login');
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    login.unmount();

    renderAt('/register');
    expect(screen.getByRole('heading', { name: /create account/i })).toBeInTheDocument();
  });

  it('protects /bookings and redirects authenticated users away from /login and /register', () => {
    const unauth = renderAt('/bookings');
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    unauth.unmount();

    seedSession('user');
    const authBookings = renderAt('/bookings');
    expect(screen.getByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    authBookings.unmount();

    const authLogin = renderAt('/login');
    expect(screen.getByRole('heading', { name: /events/i })).toBeInTheDocument();
    authLogin.unmount();

    renderAt('/register');
    expect(screen.getByRole('heading', { name: /events/i })).toBeInTheDocument();
  });

  it('enforces AdminRoute for /admin and renders 404 for unknown routes', () => {
    seedSession('user');
    const regularUser = renderAt('/admin');
    expect(screen.getByRole('alert')).toHaveTextContent(/access denied/i);
    regularUser.unmount();

    seedSession('admin');
    const adminUser = renderAt('/admin');
    expect(screen.getByRole('heading', { name: /admin dashboard/i })).toBeInTheDocument();
    adminUser.unmount();

    renderAt('/some-nonexistent-route');
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });

  it('guards /admin/events/new and /admin/events/:id/edit behind AdminRoute', () => {
    const unauthNew = renderAt('/admin/events/new');
    expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    unauthNew.unmount();

    seedSession('user');
    const userEdit = renderAt('/admin/events/evt-1/edit');
    expect(screen.getByRole('alert')).toHaveTextContent(/access denied/i);
    userEdit.unmount();

    seedSession('admin');
    const adminNew = renderAt('/admin/events/new');
    expect(screen.getByRole('heading', { name: /create event/i })).toBeInTheDocument();
    adminNew.unmount();

    renderAt('/admin/events/evt-1/edit');
    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument();
  });

  it('preserves safe protected destination with search params in GuestOnlyRoute and rejects unsafe redirects', () => {
    seedSession('user');

    const safeRedirect = render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/login', state: { from: { pathname: '/bookings', search: '?status=confirmed' } } },
        ]}
      >
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /my bookings/i })).toBeInTheDocument();
    safeRedirect.unmount();

    render(
      <MemoryRouter
        initialEntries={[
          { pathname: '/login', state: { from: { pathname: '//evil.attacker.com', search: '?x=1' } } },
        ]}
      >
        <AppProviders>
          <AppRoutes />
        </AppProviders>
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: /discover upcoming events/i })).toBeInTheDocument();
  });
});
