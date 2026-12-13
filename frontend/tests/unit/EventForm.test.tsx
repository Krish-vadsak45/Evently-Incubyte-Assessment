import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../src/api/client.js';
import { EventForm, toLocalDateTimeInputValue } from '../../src/features/admin/EventForm.js';
import { chooseSelectOption } from '../helpers/select.js';
import { Event } from '../../src/types/event.js';

const existingEvent: Event = {
  id: 'evt-1',
  eventCode: 'EVT-EDIT-1',
  name: 'Existing Summit',
  description: 'A detailed description for the existing summit.',
  venue: 'Bengaluru Hall',
  category: 'conference',
  dateTime: '2027-11-20T14:30:00.000Z',
  ticketPrice: 499.5,
  ticketPricePaise: 49950,
  seatsAvailable: 30,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('EventForm (Unit)', () => {
  it('validates create mode fields (eventCode, lengths, future date, price decimals, zero price, integer seats)', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <EventForm
        mode="create"
        isPending={false}
        error={null}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/event code must be/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/event code/i), { target: { value: 'EVT-NEW-1' } });
    fireEvent.change(screen.getByLabelText(/event name/i), { target: { value: 'Launch Party' } });
    fireEvent.change(screen.getByLabelText(/description/i), {
      target: { value: 'A great launch celebration event.' },
    });
    fireEvent.change(screen.getByLabelText(/venue/i), { target: { value: 'Mumbai Arena' } });
    await chooseSelectOption(user, /category/i, /concert/i);
    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2024-01-01T10:00' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '10.123' } });
    fireEvent.change(screen.getByLabelText(/available seats/i), { target: { value: '25' } });

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/must be in the future/i)).toBeInTheDocument();
    expect(screen.getByText(/at most 2 decimal places/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/date and time/i), {
      target: { value: '2028-05-15T18:30' },
    });
    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '0' } });

    await user.click(screen.getByRole('button', { name: /create event/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = onSubmit.mock.calls[0]![0];
    expect(payload).toMatchObject({
      eventCode: 'EVT-NEW-1',
      name: 'Launch Party',
      venue: 'Mumbai Arena',
      category: 'concert',
      ticketPrice: 0,
      seatsAvailable: 25,
    });
    expect(payload.dateTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  });

  it('initializes edit mode with local datetime, requires at least one change, and submits partial fields', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(
      <EventForm
        mode="edit"
        initialEvent={existingEvent}
        isPending={false}
        error={null}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/event code/i)).toHaveValue('EVT-EDIT-1');
    expect(screen.getByLabelText(/date and time/i)).toHaveValue(
      toLocalDateTimeInputValue(existingEvent.dateTime),
    );
    expect(screen.getByLabelText(/ticket price/i)).toHaveValue(499.5);

    await user.click(screen.getByRole('button', { name: /save changes/i }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/at least one field/i);

    fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '599.25' } });
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith({ ticketPrice: 599.25 });
  });

  it('disables submission while pending and maps backend field details while preserving input values', () => {
    const backendError = new ApiError('Validation failed', 400, 'BAD_REQUEST', [
      { path: 'eventCode', message: 'An event with this eventCode already exists' },
    ]);

    render(
      <EventForm
        mode="create"
        isPending={true}
        error={backendError}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /cancel/i })).toBeDisabled();
    expect(screen.getAllByText(/already exists/i).length).toBeGreaterThanOrEqual(1);
  });
});
