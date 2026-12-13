import { FormEvent, useRef, useState } from 'react';
import { Button } from '../../components/Button.tsx';
import { Event } from '../../types/event.ts';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog.tsx';

export interface AddSeatsModalProps {
  event: Event | null;
  isPending: boolean;
  errorMessage: string | null;
  onSubmit: (seats: number) => void;
  onClose: () => void;
}

export function AddSeatsModal({ event, isPending, errorMessage, onSubmit, onClose }: AddSeatsModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [seatsInput, setSeatsInput] = useState('10');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [prevEventId, setPrevEventId] = useState<string | null>(event?.id ?? null);

  if ((event?.id ?? null) !== prevEventId) {
    setPrevEventId(event?.id ?? null);
    setSeatsInput('10');
    setValidationError(null);
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) return;
    const trimmed = seatsInput.trim();
    const parsed = Number(trimmed);
    if (!trimmed || !Number.isSafeInteger(parsed) || parsed < 1) {
      setValidationError('Seats must be a positive whole number.');
      return;
    }
    if (event && parsed > Number.MAX_SAFE_INTEGER - event.seatsAvailable) {
      setValidationError('The new inventory would exceed the maximum safe seat count.');
      return;
    }
    setValidationError(null);
    onSubmit(parsed);
  };

  const combinedError = validationError ?? errorMessage;

  return (
    <Dialog open={Boolean(event)} onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent
        className="max-w-md"
        onOpenAutoFocus={(e) => { e.preventDefault(); inputRef.current?.focus(); }}
        onEscapeKeyDown={(e) => { if (isPending) e.preventDefault(); }}
        onPointerDownOutside={(e) => { if (isPending) e.preventDefault(); }}
      >
        {event ? (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <DialogHeader>
              <DialogTitle>Add seats</DialogTitle>
              <DialogDescription>Increase available ticket inventory for this event.</DialogDescription>
            </DialogHeader>
            <div className="rounded-xl bg-surface p-3 text-sm">
              <p className="font-bold text-ink">{event.name}</p>
              <div className="mt-1 flex items-center justify-between text-xs text-muted">
                <span className="font-mono">{event.eventCode}</span>
                <span>{event.seatsAvailable} available</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="add-seats-count" className="text-xs font-bold text-muted">Additional seats</label>
              <input
                ref={inputRef}
                id="add-seats-count"
                type="number"
                min={1}
                max={Number.MAX_SAFE_INTEGER - event.seatsAvailable}
                step={1}
                value={seatsInput}
                disabled={isPending}
                aria-invalid={combinedError ? true : undefined}
                onChange={(e) => { setSeatsInput(e.target.value); setValidationError(null); }}
                className={`field-control ${combinedError ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
              />
            </div>
            {combinedError ? <div role="alert" className="rounded-xl border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">{combinedError}</div> : null}
            <DialogFooter>
              <Button variant="outline" disabled={isPending} onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={isPending} isLoading={isPending}>{isPending ? 'Adding seats...' : 'Add seats'}</Button>
            </DialogFooter>
          </form>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
