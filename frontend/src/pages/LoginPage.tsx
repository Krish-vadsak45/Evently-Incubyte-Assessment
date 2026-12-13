import { FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client.ts';
import { Button } from '../components/Button.tsx';
import { Card } from '../components/Card.tsx';
import { Input } from '../components/Input.tsx';
import { PageContainer } from '../components/PageContainer.tsx';
import { useLoginMutation } from '../hooks/useAuthMutations.ts';
import { resolveSafeRedirect } from '../routes/AppRoutes.tsx';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const mutation = useLoginMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mutation.isPending) {
      return;
    }

    const nextErrors: { email?: string; password?: string } = {};
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      nextErrors.password = 'Password is required.';
    } else if (password.length > 128) {
      nextErrors.password = 'Password exceeds the supported length.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    mutation.mutate(
      { email: normalizedEmail, password },
      {
        onSuccess: () => {
          navigate(resolveSafeRedirect(location.state), { replace: true });
        },
      },
    );
  };

  return (
    <PageContainer title="Sign In" description="Access your Evently account.">
      <Card className="auth-card mx-auto max-w-lg overflow-hidden border-0 p-0">
        <div className="bg-primary px-6 py-5 text-white sm:px-8">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-lime">Welcome back</p>
          <p className="mt-1 text-sm text-white/65">Your next great experience is a few clicks away.</p>
        </div>
        <div className="p-6 sm:p-8">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="login-email"
            label="Email"
            type="email"
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            error={fieldErrors.email}
            disabled={mutation.isPending}
            onChange={(e) => {
              mutation.reset();
              setEmail(e.target.value);
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: undefined }));
              }
            }}
          />

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-password" className="text-xs font-bold text-muted">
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
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              maxLength={128}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              disabled={mutation.isPending}
              aria-invalid={fieldErrors.password ? 'true' : undefined}
              onChange={(e) => {
                mutation.reset();
                setPassword(e.target.value);
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }
              }}
              className={`field-control ${fieldErrors.password ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
            />
            {fieldErrors.password ? (
              <p role="alert" className="text-xs text-error">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          {mutation.isError ? (
            <div
              role="alert"
              className="rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-sm text-error"
            >
              {getAuthErrorMessage(mutation.error, 'Sign in failed. Please try again.')}
            </div>
          ) : null}

          <Button
            type="submit"
            variant="primary"
            disabled={mutation.isPending}
            isLoading={mutation.isPending}
            className="w-full"
          >
            Sign In
          </Button>
        </form>

        <p className="mt-6 border-t border-ink/10 pt-5 text-center text-sm text-muted">
          New to Evently?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Create an account
          </Link>
        </p>
        </div>
      </Card>
    </PageContainer>
  );
}
