import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from '../../src/components/ConfirmModal.js';

describe('ConfirmModal (Unit)', () => {
  it('does not render when closed', () => {
    render(
      <ConfirmModal
        isOpen={false}
        title="Cancel booking?"
        description="Restores seats."
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders accessible dialog with details, supports dismissal and Escape without confirming', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    render(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Cancelling restores your reserved seats and cannot be undone."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        onConfirm={onConfirm}
        onClose={onClose}
      >
        <p>Jazz Night — 2 tickets</p>
      </ConfirmModal>,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Cancel booking?' })).toBeInTheDocument();
    expect(screen.getByText('Jazz Night — 2 tickets')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Keep Booking' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('triggers onConfirm once and disables buttons while pending', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();

    const { rerender } = render(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Cancelling restores your reserved seats."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={false}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Cancelling restores your reserved seats."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={true}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    );

    const pendingBtn = screen.getByRole('button', { name: /cancelling/i });
    expect(pendingBtn).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep Booking' })).toBeDisabled();
  });
});
