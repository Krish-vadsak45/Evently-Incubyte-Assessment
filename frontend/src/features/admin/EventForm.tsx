import { FormEvent, useState } from 'react';
import { ApiError } from '../../api/client.ts';
import { Button } from '../../components/Button.tsx';
import { Card } from '../../components/Card.tsx';
import { Input } from '../../components/Input.tsx';
import { SelectField } from '../../components/SelectField.tsx';
import {
  CreateEventRequest,
  Event,
  EventCategory,
  UpdateEventRequest,
} from '../../types/event.ts';

const EVENT_CATEGORIES: EventCategory[] = [
  'concert',
  'conference',
  'sports',
  'theatre',
  'workshop',
  'other',
];
const EVENT_CODE_REGEX = /^[A-Z0-9_-]+$/i;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function toLocalDateTimeInputValue(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function hasAtMostTwoDecimals(value: number): boolean {
  return Number.isSafeInteger(Math.round(value * 100)) && Math.abs(Math.round(value * 100) - value * 100) < 1e-6;
}

type FormFieldKey =
  | 'eventCode'
  | 'name'
  | 'description'
  | 'venue'
  | 'category'
  | 'dateTime'
  | 'ticketPrice'
  | 'seatsAvailable';

type FieldErrors = Partial<Record<FormFieldKey, string>>;

interface EventFormBaseProps {
  isPending: boolean;
  error: unknown;
  onCancel: () => void;
}

export type EventFormProps =
  | (EventFormBaseProps & {
      mode: 'create';
      initialEvent?: never;
      onSubmit: (data: CreateEventRequest) => void;
    })
  | (EventFormBaseProps & {
      mode: 'edit';
      initialEvent: Event;
      onSubmit: (data: UpdateEventRequest) => void;
    });

function extractApiFieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || !error.details) {
    return {};
  }
  const mapped: FieldErrors = {};
  for (const detail of error.details) {
    if (detail.path && !(detail.path in mapped)) {
      mapped[detail.path as FormFieldKey] = detail.message;
    }
  }
  return mapped;
}

function getGlobalErrorMessage(error: unknown): string | null {
  if (!error) return null;
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Unable to save event. Please try again.';
}

export function EventForm(props: EventFormProps) {
  const { mode, initialEvent, isPending, error, onCancel } = props;

  const initialDateTimeLocal = initialEvent ? toLocalDateTimeInputValue(initialEvent.dateTime) : '';

  const [eventCode, setEventCode] = useState(initialEvent?.eventCode ?? '');
  const [name, setName] = useState(initialEvent?.name ?? '');
  const [description, setDescription] = useState(initialEvent?.description ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category ?? 'concert');
  const [dateTime, setDateTime] = useState(initialDateTimeLocal);
  const [ticketPrice, setTicketPrice] = useState(
    initialEvent ? String(initialEvent.ticketPrice) : '',
  );
  const [seatsAvailable, setSeatsAvailable] = useState(
    initialEvent ? String(initialEvent.seatsAvailable) : '',
  );

  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [dismissedApiError, setDismissedApiError] = useState<unknown>(null);

  const apiErrorVisible = error !== dismissedApiError;
  const apiFieldErrors = apiErrorVisible ? extractApiFieldErrors(error) : {};
  const mergedErrors: FieldErrors = { ...apiFieldErrors, ...clientErrors };
  const globalError = formError ?? (apiErrorVisible ? getGlobalErrorMessage(error) : null);

  const clearFieldError = (field: FormFieldKey) => {
    if (error) setDismissedApiError(error);
    if (clientErrors[field]) {
      setClientErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (formError) {
      setFormError(null);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isPending) {
      return;
    }

    const nextErrors: FieldErrors = {};
    const trimmedCode = eventCode.trim().toUpperCase();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const trimmedVenue = venue.trim();

    if (trimmedCode.length < 3 || trimmedCode.length > 32 || !EVENT_CODE_REGEX.test(trimmedCode)) {
      nextErrors.eventCode =
        'Event code must be 3–32 characters (letters, numbers, hyphens, underscores).';
    }
    if (trimmedName.length < 3 || trimmedName.length > 150) {
      nextErrors.name = 'Event name must be between 3 and 150 characters.';
    }
    if (trimmedDesc.length < 10 || trimmedDesc.length > 3000) {
      nextErrors.description = 'Description must be between 10 and 3000 characters.';
    }
    if (trimmedVenue.length < 2 || trimmedVenue.length > 150) {
      nextErrors.venue = 'Venue must be between 2 and 150 characters.';
    }
    if (!EVENT_CATEGORIES.includes(category)) {
      nextErrors.category = 'Select a valid event category.';
    }

    const parsedDate = dateTime.trim() ? new Date(dateTime) : null;
    if (!parsedDate || Number.isNaN(parsedDate.getTime())) {
      nextErrors.dateTime = 'Please enter a valid date and time.';
    } else if (mode === 'create' && parsedDate.getTime() <= Date.now()) {
      nextErrors.dateTime = 'Event date and time must be in the future.';
    }

    const priceTrimmed = ticketPrice.trim();
    const parsedPrice = priceTrimmed === '' ? Number.NaN : Number(priceTrimmed);
    if (
      !Number.isFinite(parsedPrice) ||
      parsedPrice < 0 ||
      !hasAtMostTwoDecimals(parsedPrice)
    ) {
      nextErrors.ticketPrice = 'Ticket price must be >= 0 with at most 2 decimal places.';
    }

    const seatsTrimmed = seatsAvailable.trim();
    const parsedSeats = seatsTrimmed === '' ? Number.NaN : Number(seatsTrimmed);
    if (!Number.isSafeInteger(parsedSeats) || parsedSeats < 0) {
      nextErrors.seatsAvailable = 'Available seats must be a non-negative safe integer.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setClientErrors(nextErrors);
      setFormError(null);
      return;
    }

    setClientErrors({});

    if (mode === 'create') {
      setFormError(null);
      props.onSubmit({
        eventCode: trimmedCode,
        name: trimmedName,
        description: trimmedDesc,
        venue: trimmedVenue,
        category,
        dateTime: parsedDate!.toISOString(),
        ticketPrice: parsedPrice,
        seatsAvailable: parsedSeats,
      });
      return;
    }

    const updatePayload: UpdateEventRequest = {};
    if (trimmedCode !== initialEvent.eventCode) updatePayload.eventCode = trimmedCode;
    if (trimmedName !== initialEvent.name) updatePayload.name = trimmedName;
    if (trimmedDesc !== initialEvent.description) updatePayload.description = trimmedDesc;
    if (trimmedVenue !== initialEvent.venue) updatePayload.venue = trimmedVenue;
    if (category !== initialEvent.category) updatePayload.category = category;
    if (dateTime !== initialDateTimeLocal) {
      updatePayload.dateTime = parsedDate!.toISOString();
    }
    if (parsedPrice !== initialEvent.ticketPrice) updatePayload.ticketPrice = parsedPrice;
    if (parsedSeats !== initialEvent.seatsAvailable) updatePayload.seatsAvailable = parsedSeats;

    if (Object.keys(updatePayload).length === 0) {
      setFormError('At least one field must be updated before saving.');
      return;
    }

    setFormError(null);
    props.onSubmit(updatePayload);
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            id="event-code"
            label="Event code"
            minLength={3}
            maxLength={32}
            placeholder="EVT-2027-01"
            value={eventCode}
            error={mergedErrors.eventCode}
            disabled={isPending}
            onChange={(e) => {
              setEventCode(e.target.value);
              clearFieldError('eventCode');
            }}
          />

          <Input
            id="event-name"
            label="Event name"
            minLength={3}
            maxLength={150}
            placeholder="Annual Tech Summit"
            value={name}
            error={mergedErrors.name}
            disabled={isPending}
            onChange={(e) => {
              setName(e.target.value);
              clearFieldError('name');
            }}
          />

          <Input
            id="event-venue"
            label="Venue"
            minLength={2}
            maxLength={150}
            placeholder="Bengaluru Convention Center"
            value={venue}
            error={mergedErrors.venue}
            disabled={isPending}
            onChange={(e) => {
              setVenue(e.target.value);
              clearFieldError('venue');
            }}
          />

          <SelectField
            id="event-category"
            label="Category"
            value={category}
            disabled={isPending}
            error={mergedErrors.category}
            options={EVENT_CATEGORIES.map((cat) => ({ value: cat, label: cat }))}
            onValueChange={(value) => {
              setCategory(value as EventCategory);
              clearFieldError('category');
            }}
          />

          <Input
            id="event-datetime"
            label="Date and time"
            type="datetime-local"
            value={dateTime}
            error={mergedErrors.dateTime}
            disabled={isPending}
            onChange={(e) => {
              setDateTime(e.target.value);
              clearFieldError('dateTime');
            }}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              id="event-price"
              label="Ticket price (INR)"
              type="number"
              min={0}
              step="0.01"
              placeholder="499.50"
              value={ticketPrice}
              error={mergedErrors.ticketPrice}
              disabled={isPending}
              onChange={(e) => {
                setTicketPrice(e.target.value);
                clearFieldError('ticketPrice');
              }}
            />

            <Input
              id="event-seats"
              label="Available seats"
              type="number"
              min={0}
              step={1}
              placeholder="100"
              value={seatsAvailable}
              error={mergedErrors.seatsAvailable}
              disabled={isPending}
              onChange={(e) => {
                setSeatsAvailable(e.target.value);
                clearFieldError('seatsAvailable');
              }}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="event-description" className="text-xs font-bold text-muted">
            Description
          </label>
          <textarea
            id="event-description"
            rows={4}
            minLength={10}
            maxLength={3000}
            placeholder="Describe the schedule, speakers, and highlights..."
            value={description}
            disabled={isPending}
            aria-invalid={mergedErrors.description ? 'true' : undefined}
            onChange={(e) => {
              setDescription(e.target.value);
              clearFieldError('description');
            }}
            className={`field-control resize-y ${mergedErrors.description ? 'border-error focus:border-error focus:ring-error/10' : ''}`}
          />
          {mergedErrors.description ? (
            <p role="alert" className="text-xs text-error">
              {mergedErrors.description}
            </p>
          ) : null}
        </div>

        {globalError ? (
          <div
            role="alert"
            className="rounded-lg border border-error/30 bg-error/5 px-3 py-2 text-sm text-error"
          >
            {globalError}
          </div>
        ) : null}

        <div className="flex flex-col-reverse gap-2 border-t border-ink/10 pt-4 sm:flex-row sm:justify-end">
          <Button variant="outline" disabled={isPending} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={isPending}>
            {isPending
              ? 'Saving...'
              : mode === 'create'
                ? 'Create Event'
                : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Card>
  );
}
