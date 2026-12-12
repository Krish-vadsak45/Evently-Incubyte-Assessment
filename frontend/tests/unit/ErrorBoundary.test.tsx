import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from '../../src/components/ErrorBoundary.tsx';

function HealthyChild() {
  return <p>Healthy content rendered</p>;
}

function ThrowingChild({ message }: { message: string }): never {
  throw new Error(message);
}

describe('ErrorBoundary (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders normal children without displaying fallback', () => {
    render(
      <ErrorBoundary>
        <HealthyChild />
      </ErrorBoundary>,
    );

    expect(screen.getByText('Healthy content rendered')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/i)).not.toBeInTheDocument();
  });

  it('catches descendant render error, shows safe fallback, and hides internal exception message', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ThrowingChild message="Sensitive internal stack detail XYZ" />
      </ErrorBoundary>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeInTheDocument();
    expect(screen.queryByText(/Sensitive internal stack detail XYZ/i)).not.toBeInTheDocument();
  });

  it('provides accessible reload and home navigation recovery actions', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const onReload = vi.fn();

    render(
      <ErrorBoundary onReload={onReload}>
        <ThrowingChild message="Render crash" />
      </ErrorBoundary>,
    );

    const reloadButton = screen.getByRole('button', { name: /Reload Page/i });
    const homeLink = screen.getByRole('link', { name: /Back to Events/i });

    expect(homeLink).toHaveAttribute('href', '/events');

    await user.click(reloadButton);
    expect(onReload).toHaveBeenCalledTimes(1);
  });

  it('keeps the fallback UI stable across re-renders after initial failure', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { rerender } = render(
      <ErrorBoundary>
        <ThrowingChild message="Initial failure" />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeInTheDocument();

    rerender(
      <ErrorBoundary>
        <HealthyChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: /Something went wrong/i })).toBeInTheDocument();
    expect(screen.queryByText('Healthy content rendered')).not.toBeInTheDocument();
  });
});
