import { Button } from '../../components/Button.tsx';
import { Input } from '../../components/Input.tsx';
import { SelectField } from '../../components/SelectField.tsx';
import { EventCategory, EventSortField, SortOrder } from '../../types/event.ts';

const CATEGORY_OPTIONS: Array<{ value: '' | EventCategory; label: string }> = [
  { value: '', label: 'All categories' },
  { value: 'concert', label: 'Concert' },
  { value: 'conference', label: 'Conference' },
  { value: 'sports', label: 'Sports' },
  { value: 'theatre', label: 'Theatre' },
  { value: 'workshop', label: 'Workshop' },
  { value: 'other', label: 'Other' },
];

const SORT_BY_OPTIONS: Array<{ value: EventSortField; label: string }> = [
  { value: 'dateTime', label: 'Date & time' },
  { value: 'ticketPrice', label: 'Ticket price' },
  { value: 'name', label: 'Event name' },
  { value: 'createdAt', label: 'Recently added' },
];

export type FilterFieldName =
  | 'q'
  | 'category'
  | 'minPrice'
  | 'maxPrice'
  | 'startDate'
  | 'endDate'
  | 'sortBy'
  | 'sortOrder';

export interface EventFiltersBarProps {
  searchInput: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  startDate: string;
  endDate: string;
  sortBy: EventSortField;
  sortOrder: SortOrder;
  hasActiveFilters: boolean;
  validationErrors?: Partial<Record<FilterFieldName, string>>;
  onSearchChange: (value: string) => void;
  onFilterChange: (field: FilterFieldName, value: string) => void;
  onReset: () => void;
}

export function EventFiltersBar({
  searchInput,
  category,
  minPrice,
  maxPrice,
  startDate,
  endDate,
  sortBy,
  sortOrder,
  hasActiveFilters,
  validationErrors = {},
  onSearchChange,
  onFilterChange,
  onReset,
}: EventFiltersBarProps) {
  return (
    <div className="surface-panel p-4 sm:p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-ink">Find your event</h2>
          <p className="mt-0.5 text-xs text-muted">Refine the calendar with a few quick filters.</p>
        </div>
        <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-lime/50 text-sm font-black text-primary">⌕</span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Input
            id="events-search"
            label="Search events"
            type="search"
            maxLength={150}
            placeholder="Search by event name or venue..."
            value={searchInput}
          error={validationErrors.q}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <SelectField id="events-category" label="Category" value={category} error={validationErrors.category} options={CATEGORY_OPTIONS} onValueChange={(value) => onFilterChange('category', value)} />

        <div className="grid grid-cols-2 gap-2">
          <SelectField id="events-sort-by" label="Sort by" value={sortBy} options={SORT_BY_OPTIONS} onValueChange={(value) => onFilterChange('sortBy', value)} />

          <SelectField id="events-sort-order" label="Order" value={sortOrder} options={[{ value: 'asc', label: 'Ascending' }, { value: 'desc', label: 'Descending' }]} onValueChange={(value) => onFilterChange('sortOrder', value)} />
        </div>

        <Input
          id="events-min-price"
          label="Min price (INR)"
          type="number"
          min={0}
          step="0.01"
          placeholder="0"
          value={minPrice}
          error={validationErrors.minPrice}
          onChange={(e) => onFilterChange('minPrice', e.target.value)}
        />

        <Input
          id="events-max-price"
          label="Max price (INR)"
          type="number"
          min={0}
          step="0.01"
          placeholder="10000"
          value={maxPrice}
          error={validationErrors.maxPrice}
          onChange={(e) => onFilterChange('maxPrice', e.target.value)}
        />

        <Input
          id="events-start-date"
          label="Start date"
          type="date"
          value={startDate}
          error={validationErrors.startDate}
          onChange={(e) => onFilterChange('startDate', e.target.value)}
        />

        <Input
          id="events-end-date"
          label="End date"
          type="date"
          value={endDate}
          error={validationErrors.endDate}
          onChange={(e) => onFilterChange('endDate', e.target.value)}
        />
      </div>

      {hasActiveFilters ? (
        <div className="mt-4 flex justify-end border-t border-ink/10 pt-4">
          <Button variant="outline" onClick={onReset}>
            Reset filters
          </Button>
        </div>
      ) : null}
    </div>
  );
}
