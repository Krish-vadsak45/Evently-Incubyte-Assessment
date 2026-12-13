import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../../src/components/Button.js';
import { Card } from '../../src/components/Card.js';
import { EmptyState } from '../../src/components/EmptyState.js';
import { Input } from '../../src/components/Input.js';
import { LoadingState } from '../../src/components/LoadingState.js';
import { PageContainer } from '../../src/components/PageContainer.js';

describe('Design System Components (Unit)', () => {
  it('renders Button variants and respects disabled and loading states', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <div>
        <Button variant="primary" onClick={onClick}>
          Primary
        </Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button disabled onClick={onClick}>
          Disabled
        </Button>
        <Button isLoading onClick={onClick}>
          Saving
        </Button>
      </div>,
    );

    const primary = screen.getByRole('button', { name: 'Primary' });
    expect(primary.className).toContain('bg-primary');
    await user.click(primary);
    expect(onClick).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('button', { name: 'Secondary' }).className).toContain('bg-lime');
    expect(screen.getByRole('button', { name: 'Outline' }).className).toContain('border');

    const disabledBtn = screen.getByRole('button', { name: 'Disabled' });
    expect(disabledBtn).toBeDisabled();
    await user.click(disabledBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const loadingBtn = screen.getByRole('button', { name: /saving/i });
    expect(loadingBtn).toBeDisabled();
  });

  it('associates Input label with input element and displays error state accessibly', () => {
    render(
      <Input
        id="email-input"
        label="Email address"
        error="Please enter a valid email"
        placeholder="you@example.com"
      />,
    );

    const input = screen.getByLabelText('Email address');
    expect(input).toHaveAttribute('id', 'email-input');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Please enter a valid email');
  });

  it('renders Card, PageContainer, LoadingState, and EmptyState', () => {
    render(
      <PageContainer title="Upcoming Events" description="Browse curated live experiences.">
        <Card title="Featured">
          <LoadingState message="Loading events..." />
          <EmptyState
            title="No events found"
            description="Try adjusting your search filters."
            action={<Button variant="outline">Reset</Button>}
          />
        </Card>
      </PageContainer>,
    );

    expect(screen.getByRole('heading', { name: 'Upcoming Events' })).toBeInTheDocument();
    expect(screen.getByText('Featured')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Loading events...');
    expect(screen.getByText('No events found')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeInTheDocument();
  });
});
