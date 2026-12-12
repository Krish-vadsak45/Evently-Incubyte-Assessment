import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../../src/api/auth.api.js';
import { ApiError } from '../../src/api/client.js';
import { AUTH_STORAGE_KEY, AuthProvider } from '../../src/contexts/AuthContext.js';
import { RegisterPage } from '../../src/pages/RegisterPage.js';
import { AuthResult } from '../../src/types/auth.js';

function encodeBase64Url(value: string): string {
  const bytes = new TextEncoder().encode(value);
  const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('');
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function createValidJwt(): string {
  const header = encodeBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const payload = encodeBase64Url(JSON.stringify({ sub: 'u-1', role: 'user', exp }));
  return `${header}.${payload}.sig`;
}

function renderRegister() {
  localStorage.clear();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/register']}>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<div>Login Page Route</div>} />
            <Route path="/events" element={<div>Events Page Route</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  );
}

describe('RegisterPage (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('validates name (2-100), email, and password (8-128) client-side', async () => {
    const user = userEvent.setup();
    const registerSpy = vi.spyOn(authApi, 'registerUser');

    renderRegister();

    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'bad-email' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'short' } });

    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(registerSpy).not.toHaveBeenCalled();
    expect(screen.getByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(screen.getByText(/valid email/i)).toBeInTheDocument();
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument();
  });

  it('displays 409 duplicate email error while preserving inputs, then registers and redirects', async () => {
    const user = userEvent.setup();
    let resolveRegister!: (val: AuthResult) => void;
    const pending = new Promise<AuthResult>((resolve) => {
      resolveRegister = resolve;
    });

    const registerSpy = vi
      .spyOn(authApi, 'registerUser')
      .mockRejectedValueOnce(new ApiError('Email is already registered', 409, 'CONFLICT'))
      .mockReturnValueOnce(pending);

    renderRegister();

    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: 'Ada Lovelace' } });
    fireEvent.change(screen.getByLabelText(/email/i), { target: { value: 'ada@evently.test' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'Password123' } });

    await user.click(screen.getByRole('button', { name: /create account/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/already registered/i);
    expect(screen.getByLabelText(/full name/i)).toHaveValue('Ada Lovelace');
    expect(screen.getByLabelText(/email/i)).toHaveValue('ada@evently.test');

    const submitBtn = screen.getByRole('button', { name: /create account/i });
    await user.click(submitBtn);
    expect(submitBtn).toBeDisabled();
    expect(registerSpy).toHaveBeenCalledTimes(2);

    const token = createValidJwt();
    resolveRegister({
      token,
      user: {
        id: 'u-1',
        name: 'Ada Lovelace',
        email: 'ada@evently.test',
        role: 'user',
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    });

    await waitFor(() => expect(screen.getByText('Events Page Route')).toBeInTheDocument());
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toContain(token);
  });
});
