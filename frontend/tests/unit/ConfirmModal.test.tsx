import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from '../../src/components/ConfirmModal.js';

describe('ConfirmModal (Unit)', () => {
  it('keeps closed dialogs out of the accessibility tree', () => {
    render(<ConfirmModal isOpen={false} title="Cancel booking?" description="Restores seats." onConfirm={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders an accessible confirmation dialog and invokes confirm/cancel actions', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(
      <ConfirmModal isOpen title="Cancel booking?" description="Cancelling restores your reserved seats." confirmLabel="Confirm Cancellation" cancelLabel="Keep Booking" onConfirm={onConfirm} onClose={onClose}>
        <p>Jazz Night — 2 tickets</p>
      </ConfirmModal>,
    );
    expect(screen.getByRole('dialog', { name: 'Cancel booking?' })).toHaveAccessibleDescription('Cancelling restores your reserved seats.');
    expect(screen.getByText('Jazz Night — 2 tickets')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: 'Keep Booking' }));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('blocks escape while pending and disables both actions', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<ConfirmModal isOpen title="Cancel booking?" description="Restores seats." pendingLabel="Cancelling..." isPending onConfirm={vi.fn()} onClose={onClose} />);
    expect(screen.getByRole('button', { name: /cancelling/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.pointerDown(document.body, { button: 0 });
    expect(onClose).not.toHaveBeenCalled();
  });
});
