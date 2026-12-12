import { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from './Button.tsx';

export interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    console.error('Unhandled UI rendering error:', error.name, errorInfo.componentStack);
  }

  private handleReload = (): void => {
    if (this.props.onReload) {
      this.props.onReload();
      return;
    }
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-12 text-ink">
        <div
          role="alert"
          aria-live="assertive"
          className="w-full max-w-md rounded-xl border border-error/30 bg-white p-6 text-center shadow-sm"
        >
          <h1 className="text-xl font-bold text-error">Something went wrong</h1>
          <p className="mt-2 text-sm text-ink/75">
            An unexpected rendering error occurred. Please reload the page or return to upcoming
            events.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <Button type="button" variant="primary" onClick={this.handleReload}>
              Reload Page
            </Button>
            <a
              href="/events"
              className="inline-flex items-center justify-center rounded-lg border border-ink/20 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              Back to Events
            </a>
          </div>
        </div>
      </div>
    );
  }
}
