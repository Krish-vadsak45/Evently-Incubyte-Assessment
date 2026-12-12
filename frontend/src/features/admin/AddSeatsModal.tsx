import { FormEvent, KeyboardEvent as ReactKeyboardEvent, useEffect, useId, useRef, useState } from 'react';
import { Button } from '../../components/Button.tsx';
import { Event } from '../../types/event.ts';

export interface AddSeatsModalProps {
  event: Event | null;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (seats: number) => void;
  onClose: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)';

export function AddSeatsModal({
  event,
  isPending,
  errorMessage,
  onSubmit,
  onClose,
}: AddSeatsModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [seatsInput, setSeatsInput] = useState('10');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [prevEventId, setPrevEventId] = useState<string | null>(event?.id ?? null);

  if ((event?.id ?? null) !== prevEventId) {
    setPrevEventId(event?.id ?? null);
    setSeatsInput('10');
    setValidationError(null);
  }

  const isOpen = Boolean(event);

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

      inputRef.current?.focus();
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

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLDialogElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      if (!isPending) {
        onClose();
      }
      return;
    }

    if (e.key !== 'Tab' || !dialogRef.current) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
    );
    if (focusable.length === 0) {
      e.preventDefault();
      return;
    }

    const first = focusable[0]!;
    const last = focusable[focusable.length - 1]!;
    const active = document.activeElement;

    if (e.shiftKey) {
      if (active === first || !dialogRef.current.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (active === last || !dialogRef.current.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) {
      return;
    }

    const trimmed = seatsInput.trim();
    if (!trimmed) {
      setValidationError('Please enter a positive whole number of seats.');
      return;
    }

    const parsed = Number(trimmed);
    if (
      !Number.isFinite(parsed) ||
      !Number.isInteger(parsed) ||
      !Number.isSafeInteger(parsed) ||
      parsed < 1
    ) {
      setValidationError('Seats must be a positive whole safe integer (>= 1).');
      return;
    }

    setValidationError(null);
    onSubmit(parsed);
  };

  const combinedError = validationError ?? errorMessage;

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
      {event ? (
        <form onSubmit={handleSubmit} noValidate className="p-6">
          <h2 id={titleId} className="text-lg font-semibold text-ink">
            Add Seats
          </h2>
          <p id={descriptionId} className="mt-1 text-sm text-ink/70">
            Increase available ticket inventory for this event.
          </p>

          <div className="mt-4 rounded-lg bg-surface p-3 text-sm">
            <p className="font-medium text-ink">{event.name}</p>
            <div className="mt-1 flex items-center justify-between text-xs text-ink/70">
              <span className="font-mono">{event.eventCode}</span>
              <span>{event.seatsAvailable} available</span>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="add-seats-count" className="mb-1.5 block text-sm font-medium text-ink">
              Additional seats
            </label>
            <input
              ref={inputRef}
              id="add-seats-count"
              type="number"
              min={1}
              step={1}
              value={seatsInput}
              disabled={isPending}
              aria-invalid={combinedError ? 'true' : undefined}
              onChange={(e) => {
                setSeatsInput(e.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-surface ${
                combinedError ? 'border-error' : 'border-ink/20'
              }`}
            />
          </div>

          {combinedError ? (
            <div
              role="alert"
              className="mt-3 rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-xs text-error"
            >
              {combinedError}
            </div>
          ) : null}

          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" disabled={isPending} onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={isPending}>
              {isPending ? 'Adding seats...' : 'Add Seats'}
            </Button>
          </div>
        </form>
      ) : null}
    </dialog>
  );
}
