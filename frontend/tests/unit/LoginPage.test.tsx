import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../../src/api/auth.api.js';
import { ApiError } from '../../src/api/client.js';
import { AUTH_STORAGE_KEY, AuthProvider } from '../../src/contexts/AuthContext.js';
import { LoginPage } from '../../src/pages/LoginPage.js';
import { AuthResult } from '../../src/types/auth.js';

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createValidJwt(role: 'user' | 'admin' = 'user'): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = encodeBase64Url(JSON.stringify({ sub: 'u-1', role, exp }));
  return `${header}.${payload}.sig`;
}

function renderLogin(initialEntry: string | { pathname: string; state?: unknown } = '/login') {
  localStorage.clear();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<div>Register Page Route</div>} />
            <Route path="/events" element={<div>Events Page Route</div>} />
            <Route path="/bookings" element={<div>My Bookings Route</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('LoginPage (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('validates email and password client-side and links to registration', async () => {
    const user = userEvent.setup();
    const loginSpy = vi.spyOn(authApi, 'loginUser');

    renderLogin();

    expect(screen.getByRole('link', { name: /create an account|register/i })).toHaveAttribute(
      'href',
      '/register',
    );

    await user.click(screen.getByRole('button', { name: /sign in/i }));
    expect(loginSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/password is required/i)).toBeInTheDocument();
  });

  it('logs in, persists session, prevents duplicate submit while pending, and redirects to /events', async () => {
    const user = userEvent.setup();
    let resolveLogin!: (val: AuthResult) => void;
    const pending = new Promise<AuthResult>((resolve) => {
      resolveLogin = resolve;
    });
    const loginSpy = vi.spyOn(authApi, 'loginUser').mockReturnValue(pending);

    renderLogin();

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ada@evently.test' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });

    const submitBtn = screen.getByRole('button', { name: /sign in/i });
    await user.click(submitBtn);
    expect(submitBtn).toBeDisabled();
    await user.click(submitBtn);
    expect(loginSpy).toHaveBeenCalledTimes(1);
    expect(loginSpy).toHaveBeenCalledWith({
      email: 'ada@evently.test',
      password: 'Password123',
    });

    const token = createValidJwt('user');
    resolveLogin({
      token,
      user: {
        id: 'u-1',
        name: 'Ada',
        email: 'ada@evently.test',
        role: 'user',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    });

    await waitFor(() => expect(screen.getByText('Events Page Route')).toBeInTheDocument());
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain(token);
  });

  it('redirects to preserved protected destination and preserves email on 401 invalid credentials', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'loginUser')
      .mockRejectedValueOnce(new ApiError('Invalid email or password', 401, 'UNAUTHORIZED'))
      .mockResolvedValueOnce({
        token: createValidJwt('user'),
        user: {
          id: 'u-1',
          name: 'Ada',
          email: 'ada@evently.test',
          role: 'user',
          createdAt: '2026-01-01T00:00:00.000Z',
        },
      });

    renderLogin({
      pathname: '/login',
      state: { from: { pathname: '/bookings', search: '' } },
    });

    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ada@evently.test' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'wrongpass' } });
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
    expect(screen.getByLabelText(/email/i)).toHaveValue('ada@evently.test');

    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(screen.getByText('My Bookings Route')).toBeInTheDocument());
  });
});
