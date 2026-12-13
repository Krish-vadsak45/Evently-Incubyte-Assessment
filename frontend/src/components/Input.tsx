import { InputHTMLAttributes, useId } from 'react';
import { cn } from '../lib/utils.ts';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  helperText?: string;
}

export function Input({
  label,
  error,
  helperText,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-xs font-bold text-muted">
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={error ? true : undefined}
        className={cn('field-control', error && 'border-error focus:border-error focus:ring-error/10', className)}
        {...props}
      />
      {error ? (
        <p role="alert" className="text-xs text-error">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-ink/60">{helperText}</p>
      ) : null}
    </div>
  );
}
