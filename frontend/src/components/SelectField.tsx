import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select.tsx';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  options: SelectOption[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  error?: string;
}

const EMPTY_VALUE = '__evently_select_empty__';

export function SelectField({
  id,
  label,
  value,
  options,
  onValueChange,
  placeholder = 'Select an option',
  disabled = false,
  error,
}: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-bold text-muted">
        {label}
      </label>
      <Select
        value={value === '' ? EMPTY_VALUE : value}
        onValueChange={(next) => onValueChange(next === EMPTY_VALUE ? '' : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id} aria-invalid={error ? true : undefined} className={error ? 'border-error focus:border-error focus:ring-error/10' : undefined}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option.value || EMPTY_VALUE}
              value={option.value || EMPTY_VALUE}
              disabled={option.disabled}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error ? <p role="alert" className="text-xs text-error">{error}</p> : null}
    </div>
  );
}
