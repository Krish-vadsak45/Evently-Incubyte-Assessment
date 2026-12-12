import { KeyboardEvent as ReactKeyboardEvent, ReactNode, useEffect, useId, useRef } from 'react';
import { Button } from './Button.tsx';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  pendingLabel?: string;
  cancelLabel?: string;
  isPending?: boolean;
  errorMessage?: string | null;
  children?: ReactNode;
  onConfirm: () => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)';

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  pendingLabel = 'Processing...',
  cancelLabel = 'Cancel',
  isPending = false,
  errorMessage = null,
  children,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    if (isOpen) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;

      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else if (!dialog.hasAttribute('open')) {
        dialog.setAttribute('open', '');
      }

      if (cancelBtnRef.current && !cancelBtnRef.current.disabled) {
        cancelBtnRef.current.focus();
      } else {
        dialog.focus();
      }
      return;
    }

    if (dialog.open || dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }

    if (previousFocusRef.current) {
      previousFocusRef.current.focus();
      previousFocusRef.current = null;
    }
  }, [isOpen]);

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!isPending) {
        onClose();
      }
      return;
    }

    if (event.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !dialogRef.current.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialogRef.current.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      tabIndex={-1}
      onCancel={(e) => {
        e.preventDefault();
        if (!isPending) {
          onClose();
        }
      }}
      onKeyDown={handleKeyDown}
      onClick={(e) => {
        if (e.target === dialogRef.current && !isPending) {
          onClose();
        }
      }}
      className="m-auto w-full max-w-md rounded-xl border border-ink/10 bg-white p-0 text-ink shadow-xl backdrop:bg-ink/50 backdrop:backdrop-blur-xs"
    >
      {isOpen ? (
        <div className="p-6">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            {title}
          </h2>
          <p id={descriptionId} className="mt-2 text-sm text-ink/75">
            {description}
          </p>

          {children ? (
            <div className="mt-4 rounded-lg bg-surface p-3 text-sm text-ink">{children}</div>
          ) : null}

          {errorMessage ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-xs text-error"
            >
              {errorMessage}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              ref={cancelBtnRef}
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-lg border border-ink/20 bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {cancelLabel}
            </button>
            <Button
              variant="primary"
              disabled={isPending}
              onClick={onConfirm}
              className="bg-error hover:bg-error/90"
            >
              {isPending ? pendingLabel : confirmLabel}
            </Button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
