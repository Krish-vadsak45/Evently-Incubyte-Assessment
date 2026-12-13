import { ReactNode } from 'react';
import { Button } from './Button.tsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog.tsx';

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
  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open && !isPending) onClose(); }}>
      <DialogContent onEscapeKeyDown={(event) => { if (isPending) event.preventDefault(); }} onPointerDownOutside={(event) => { if (isPending) event.preventDefault(); }}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children ? <div className="rounded-xl bg-surface p-3 text-sm text-ink">{children}</div> : null}
        {errorMessage ? (
          <div role="alert" className="rounded-xl border border-error/30 bg-error/5 px-3 py-2 text-sm text-error">
            {errorMessage}
          </div>
        ) : null}
        <DialogFooter>
          <Button variant="outline" disabled={isPending} onClick={onClose}>{cancelLabel}</Button>
          <Button variant="destructive" disabled={isPending} isLoading={isPending} onClick={onConfirm}>
            {isPending ? pendingLabel : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
