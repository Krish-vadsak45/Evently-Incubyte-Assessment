import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfirmModal } from '../../src/components/ConfirmModal.js';

describe('ConfirmModal (Unit)', () => {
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

  it('does not call showModal or expose dialog when closed', () => {
    render(
      <ConfirmModal
        isOpen={false}
        title="Cancel booking?"
        description="Restores seats."
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(showModalSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens using native showModal(), sets accessible name/description, moves focus in, and avoids duplicate showModal calls', () => {
    const { rerender } = render(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Cancelling restores your reserved seats and cannot be undone."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      >
        <p>Jazz Night — 2 tickets</p>
      </ConfirmModal>,
    );

    expect(showModalSpy).toHaveBeenCalledTimes(1);
    const dialog = screen.getByRole('dialog', { name: 'Cancel booking?' });
    expect(dialog.tagName).toBe('DIALOG');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleDescription(
      'Cancelling restores your reserved seats and cannot be undone.',
    );
    expect(screen.getByText('Jazz Night — 2 tickets')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keep Booking' })).toHaveFocus();

    rerender(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Cancelling restores your reserved seats and cannot be undone."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      >
        <p>Jazz Night — 2 tickets</p>
      </ConfirmModal>,
    );
    expect(showModalSpy).toHaveBeenCalledTimes(1);
  });

  it('traps Tab and Shift+Tab focus inside the dialog', async () => {
    const user = userEvent.setup();
    render(
      <div>
        <button type="button">Outside Before</button>
        <ConfirmModal
          isOpen={true}
          title="Cancel booking?"
          description="Restores seats."
          confirmLabel="Confirm Cancellation"
          cancelLabel="Keep Booking"
          onConfirm={vi.fn()}
          onClose={vi.fn()}
        />
        <button type="button">Outside After</button>
      </div>,
    );

    const keepBtn = screen.getByRole('button', { name: 'Keep Booking' });
    const confirmBtn = screen.getByRole('button', { name: 'Confirm Cancellation' });

    expect(keepBtn).toHaveFocus();
    await user.tab();
    expect(confirmBtn).toHaveFocus();
    await user.tab();
    expect(keepBtn).toHaveFocus();
    await user.tab({ shift: true });
    expect(confirmBtn).toHaveFocus();
  });

  it('handles Escape and native cancel event when not pending, and blocks dismissal while pending', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    const { rerender } = render(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Restores seats."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        isPending={false}
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog');
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);

    rerender(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Restores seats."
        confirmLabel="Confirm Cancellation"
        cancelLabel="Keep Booking"
        isPending={true}
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    );

    const cancelEvent = new Event('cancel', { cancelable: true });
    fireEvent(dialog, cancelEvent);
    expect(cancelEvent.defaultPrevented).toBe(true);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('restores focus to the triggering element after close and disables actions while pending', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onClose = vi.fn();

    const trigger = document.createElement('button');
    trigger.textContent = 'Trigger';
    document.body.appendChild(trigger);
    trigger.focus();

    const { rerender } = render(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Restores seats."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={false}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Confirm Cancellation' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    rerender(
      <ConfirmModal
        isOpen={true}
        title="Cancel booking?"
        description="Restores seats."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={true}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    expect(screen.getByRole('button', { name: /cancelling/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Keep Booking' })).toBeDisabled();

    rerender(
      <ConfirmModal
        isOpen={false}
        title="Cancel booking?"
        description="Restores seats."
        confirmLabel="Confirm Cancellation"
        pendingLabel="Cancelling..."
        cancelLabel="Keep Booking"
        isPending={false}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );

    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
    trigger.remove();
  });
});
