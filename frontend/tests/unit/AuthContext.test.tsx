import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { triggerUnauthorizedHandler } from '../../src/api/client.js';
import { AUTH_STORAGE_KEY, AuthProvider } from '../../src/contexts/AuthContext.js';
import { useAuth } from '../../src/hooks/useAuth.js';
import { AuthResult } from '../../src/types/auth.js';

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createJwt(expOffsetSeconds: number, role: 'user' | 'admin' = 'user'): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + expOffsetSeconds;
  const payload = encodeBase64Url(JSON.stringify({ sub: 'user-1', role, exp }));
  return `${header}.${payload}.sig`;
}

function AuthConsumer() {
  const { user, token, isAuthenticated, isAdmin, isLoading, loginSession, logout } = useAuth();
  const validAdminAuth: AuthResult = {
    token: createJwt(3600, 'admin'),
    user: {
      id: 'admin-1',
      name: 'Admin User',
      email: 'admin@evently.test',
      role: 'admin',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  };
  const expiredAuth: AuthResult = {
    token: createJwt(-60, 'user'),
    user: {
      id: 'user-2',
      name: 'Expired User',
      email: 'expired@evently.test',
      role: 'user',
      createdAt: '2026-01-01T00:00:00.000Z',
    },
  };

  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="admin">{String(isAdmin)}</span>
      <span data-testid="email">{user?.email ?? 'none'}</span>
      <span data-testid="token">{token ?? 'none'}</span>
      <button type="button" onClick={() => loginSession(validAdminAuth)}>
        Login Admin
      </button>
      <button type="button" onClick={() => loginSession(expiredAuth)}>
        Login Expired
      </button>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </div>
  );
}

describe('AuthContext & useAuth (Unit)', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('starts unauthenticated when no session is stored', async () => {
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('admin')).toHaveTextContent('false');
    expect(screen.getByTestId('email')).toHaveTextContent('none');
  });

  it('restores a valid stored session and derives isAdmin', async () => {
    const token = createJwt(3600, 'admin');
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token,
        user: {
          id: 'u-1',
          name: 'Admin',
          email: 'admin@evently.test',
          role: 'admin',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      }),
    );

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
    expect(screen.getByTestId('email')).toHaveTextContent('admin@evently.test');
    expect(screen.getByTestId('token')).toHaveTextContent(token);
  });

  it('clears expired, malformed token, or malformed JSON stored sessions without crashing', async () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token: createJwt(-120, 'user'),
        user: { id: 'u-1', name: 'U', email: 'u@test.com', role: 'user', createdAt: '2026-01-01' },
      }),
    );

    const { unmount } = render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    unmount();

    localStorage.setItem(AUTH_STORAGE_KEY, '{not-valid-json');
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );
    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('handles localStorage access errors gracefully', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage disabled');
    });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByTestId('loading')).toHaveTextContent('false'));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
  });

  it('persists valid loginSession, rejects expired loginSession, and clears on logout', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Login Expired' }));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Login Admin' }));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');
    expect(screen.getByTestId('admin')).toHaveTextContent('true');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).not.toBeNull();

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(screen.getByTestId('admin')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('clears the active session when the API client triggers onUnauthorized', async () => {
    const user = userEvent.setup();
    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Login Admin' }));
    expect(screen.getByTestId('authenticated')).toHaveTextContent('true');

    act(() => {
      triggerUnauthorizedHandler();
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('false');
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('clears React Query cache on manual logout and 401 unauthorized, but not on initial hydration', async () => {
    const user = userEvent.setup();
    const token = createJwt(3600, 'user');
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({
        token,
        user: {
          id: 'u-1',
          name: 'User',
          email: 'user@evently.test',
          role: 'user',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      }),
    );

    const queryClient = new QueryClient();
    queryClient.setQueryData(['bookings', 'me', 'u-1'], { bookings: ['cached'] });
    const clearSpy = vi.spyOn(queryClient, 'clear');

    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AuthConsumer />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(clearSpy).not.toHaveBeenCalled();
    expect(queryClient.getQueryData(['bookings', 'me', 'u-1'])).toEqual({ bookings: ['cached'] });

    await user.click(screen.getByRole('button', { name: 'Logout' }));
    expect(clearSpy).toHaveBeenCalledTimes(1);
    expect(queryClient.getQueryData(['bookings', 'me', 'u-1'])).toBeUndefined();

    await user.click(screen.getByRole('button', { name: 'Login Admin' }));
    queryClient.setQueryData(['bookings', 'me', 'admin-1'], { bookings: ['admin-cached'] });

    act(() => {
      triggerUnauthorizedHandler();
    });
    expect(clearSpy).toHaveBeenCalledTimes(2);
    expect(queryClient.getQueryData(['bookings', 'me', 'admin-1'])).toBeUndefined();
  });
});
