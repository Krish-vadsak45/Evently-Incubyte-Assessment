import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AddSeatsModal } from '../../src/features/admin/AddSeatsModal.js';
import { Event } from '../../src/types/event.js';

const sampleEvent: Event = {
  id: 'evt-1', eventCode: 'EVT-CONF-1', name: 'Architecture Summit', description: 'Engineering conference.',
  venue: 'Hyderabad', category: 'conference', dateTime: '2024-01-01T10:00:00.000Z', ticketPrice: 999,
  ticketPricePaise: 99900, seatsAvailable: 12, createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('AddSeatsModal (Unit)', () => {
  it('validates positive safe quantities and submits a valid amount', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<AddSeatsModal event={sampleEvent} isPending={false} errorMessage={null} onSubmit={onSubmit} onClose={vi.fn()} />);
    expect(screen.getByRole('dialog', { name: /add seats/i })).toBeInTheDocument();
    expect(screen.getByText('Architecture Summit')).toBeInTheDocument();

    const input = screen.getByLabelText(/additional seats/i);
    const submit = screen.getByRole('button', { name: /add seats/i });
    for (const invalid of ['', '0', '-5', '2.5', '9007199254740992']) {
      fireEvent.change(input, { target: { value: invalid } });
      await user.click(submit);
      expect(screen.getByRole('alert')).toHaveTextContent(/positive whole/i);
      expect(onSubmit).not.toHaveBeenCalled();
    }
    fireEvent.change(input, { target: { value: '25' } });
    await user.click(submit);
    expect(onSubmit).toHaveBeenCalledWith(25);
  });

  it('disables actions and blocks dismissal while pending; escape closes when idle', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { rerender } = render(<AddSeatsModal event={sampleEvent} isPending onSubmit={vi.fn()} errorMessage="Event unavailable" onClose={onClose} />);
    expect(screen.getByRole('button', { name: /adding seats/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Event unavailable');
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();

    rerender(<AddSeatsModal event={sampleEvent} isPending={false} errorMessage={null} onSubmit={vi.fn()} onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledOnce();
  });
});
