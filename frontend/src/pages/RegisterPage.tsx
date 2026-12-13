import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Button } from '../components/Button.tsx';
import { Card } from '../components/Card.tsx';
import { Input } from '../components/Input.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { useRegisterMutation } from '../hooks/useAuthMutations.ts';
import { resolveSafeRedirect } from '../routes/AppRoutes.tsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type RegisterFieldErrors = {
  name?: string;
  email?: string;
  password?: string;
};

function extractApiFieldErrors(error: unknown): RegisterFieldErrors {
  if (!(error instanceof ApiError) || !error.details) {
    return {};
  }
  const mapped: RegisterFieldErrors = {};
  for (const detail of error.details) {
    if (
      (detail.path === 'name' || detail.path === 'email' || detail.path === 'password') &&
      !mapped[detail.path]
    ) {
      mapped[detail.path] = detail.message;
    }
  }
  return mapped;
}

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const mutation = useRegisterMutation();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState<RegisterFieldErrors>({});

  const apiErrors = extractApiFieldErrors(mutation.error);
  const mergedErrors: RegisterFieldErrors = { ...apiErrors, ...clientErrors };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mutation.isPending) {
      return;
    }

    const nextErrors: RegisterFieldErrors = {};
    const trimmedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2 || trimmedName.length > 100) {
      nextErrors.name = 'Name must be at least 2 characters (max 100).';
    }
    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (password.length < 8 || password.length > 128) {
      nextErrors.password = 'Password must be 8–128 characters.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      return;
    }

    setClientErrors({});
    mutation.mutate(
      { name: trimmedName, email: normalizedEmail, password },
      {
        onSuccess: () => {
          navigate(resolveSafeRedirect(location.state), { replace: true });
        },
      },
    );
  };

  const globalErrorMessage = mutation.isError
    ? mutation.error instanceof Error
      ? mutation.error.message
      : 'Registration failed. Please try again.'
    : null;

  return (
    <PageContainer title="Create Account" description="Register to book event tickets.">
      <Card className="auth-card mx-auto max-w-lg overflow-hidden border-0 p-0">
        <div className="bg-primary px-6 py-5 text-white sm:px-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">Join Evently</p>
          <p className="mt-1 text-sm text-white/65">One account, a whole calendar of experiences.</p>
        </div>
        <div className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="register-name"
            label="Full name"
            type="text"
            minLength={2}
            maxLength={100}
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            error={mergedErrors.name}
            disabled={mutation.isPending}
            onChange={(e) => {
              mutation.reset();
              setName(e.target.value);
              if (clientErrors.name) {
                setClientErrors((prev) => ({ ...prev, name: undefined }));
              }
            }}
          />

          <Input
            id="register-email"
            label="Email"
            type="email"
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={mergedErrors.email}
            disabled={mutation.isPending}
            onChange={(e) => {
              mutation.reset();
              setEmail(e.target.value);
              if (clientErrors.email) {
                setClientErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="register-password" className="text-xs font-bold text-muted">
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
            <input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              disabled={mutation.isPending}
              aria-invalid={mergedErrors.password ? 'true' : undefined}
              onChange={(e) => {
                mutation.reset();
                setPassword(e.target.value);
                if (clientErrors.password) {
                  setClientErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              className={`field-control ${mergedErrors.password ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
            />
            {mergedErrors.password ? (
              <p role="alert" className="text-xs text-error">
                {mergedErrors.password}
              </p>
            ) : (
              <p className="text-xs text-ink/60">Choose 8–128 characters.</p>
            )}
          </div>

          {globalErrorMessage ? (
            <div
              role="alert"
              className="rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-sm text-error"
            >
              {globalErrorMessage}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending}
            isLoading={mutation.isPending}
            className="w-full"
          >
            Create Account
          </Button>
        </form>

        <p className="mt-6 border-t border-ink/10 pt-5 text-center text-sm text-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Sign in
          </Link>
        </p>
        </div>
      </Card>
    </PageContainer>
  );
}
