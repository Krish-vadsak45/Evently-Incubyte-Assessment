import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AddSeatsModal } from '../../src/features/admin/AddSeatsModal.js';
import { Event } from '../../src/types/event.js';

const sampleEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-CONF-1',
  name: 'Architecture Summit',
  description: 'Engineering conference.',
  venue: 'Hyderabad',
  category: 'conference',
  dateTime: '2024-01-01T10:00:00.000Z',
  ticketPrice: 999,
  ticketPricePaise: 99900,
  seatsAvailable: 12,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('AddSeatsModal (Unit)', () => {
  let showModalSpy: ReturnType<typeof vi.fn>;
  let closeSpy: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    showModalSpy = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
    });
    closeSpy = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    });

    HTMLDialogElement.prototype.showModal = showModalSpy as unknown as () => void;
    HTMLDialogElement.prototype.close = closeSpy as unknown as (returnValue?: string) => void;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays event info, opens via showModal, and validates positive safe integers', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <AddSeatsModal
        event={sampleEvent}
        isPending={false}
        errorMessage={null}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole('dialog');
    expect(dialog.tagName).toBe('DIALOG');
    expect(screen.getByText('Architecture Summit')).toBeInTheDocument();
    expect(screen.getByText('EVT-CONF-1')).toBeInTheDocument();
    expect(screen.getByText(/12 available/i)).toBeInTheDocument();

    const input = screen.getByLabelText(/additional seats/i);
    const submitBtn = screen.getByRole('button', { name: /add seats/i });

    for (const invalid of ['', '0', '-5', '2.5', '9007199254740992']) {
      fireEvent.change(input, { target: { value: invalid } });
      await user.click(submitBtn);
      expect(screen.getByRole('alert')).toHaveTextContent(/positive whole/i);
      expect(onSubmit).not.toHaveBeenCalled();
    }

    fireEvent.change(input, { target: { value: '25' } });
    await user.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(25);
  });

  it('disables actions while pending, blocks Escape while pending, and restores focus on close', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const trigger = document.createElement('button');
    trigger.textContent = 'Open';
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(
      <AddSeatsModal
        event={sampleEvent}
        isPending={false}
        errorMessage={null}
        onSubmit={vi.fn()}
        onClose={onClose}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <AddSeatsModal
        event={sampleEvent}
        isPending={true}
        errorMessage="Event not found"
        onSubmit={vi.fn()}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('button', { name: /adding seats/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent('Event not found');

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <AddSeatsModal
        event={null}
        isPending={false}
        errorMessage={null}
        onSubmit={vi.fn()}
        onClose={onClose}
      />,
    );

    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
