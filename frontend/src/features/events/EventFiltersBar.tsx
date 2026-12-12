import { Button } from '../../components/Button.tsx';
import { Input } from '../../components/Input.tsx';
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
  onSearchChange,
  onFilterChange,
  onReset,
}: EventFiltersBarProps) {
  return (
    <div className="rounded-xl border border-ink/10 bg-white p-4 shadow-xs sm:p-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2">
          <Input
            id="events-search"
            label="Search events"
            type="search"
            placeholder="Search by event name or venue..."
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="events-category" className="text-sm font-medium text-ink">
            Category
          </label>
          <select
            id="events-category"
            value={category}
            onChange={(e) => onFilterChange('category', e.target.value)}
            className="w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value || 'all'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="events-sort-by" className="text-sm font-medium text-ink">
              Sort by
            </label>
            <select
              id="events-sort-by"
              value={sortBy}
              onChange={(e) => onFilterChange('sortBy', e.target.value)}
              className="w-full rounded-lg border border-ink/20 bg-white px-2.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            >
              {SORT_BY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="events-sort-order" className="text-sm font-medium text-ink">
              Order
            </label>
            <select
              id="events-sort-order"
              value={sortOrder}
              onChange={(e) => onFilterChange('sortOrder', e.target.value)}
              className="w-full rounded-lg border border-ink/20 bg-white px-2.5 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1"
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>
        </div>

        <Input
          id="events-min-price"
          label="Min price (INR)"
          type="number"
          min={0}
          step="0.01"
          placeholder="0"
          value={minPrice}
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
          onChange={(e) => onFilterChange('maxPrice', e.target.value)}
        />

        <Input
          id="events-start-date"
          label="Start date"
          type="date"
          value={startDate}
          onChange={(e) => onFilterChange('startDate', e.target.value)}
        />

        <Input
          id="events-end-date"
          label="End date"
          type="date"
          value={endDate}
          onChange={(e) => onFilterChange('endDate', e.target.value)}
        />
      </div>

      {hasActiveFilters ? (
        <div className="mt-4 flex justify-end border-t border-ink/10 pt-3">
          <Button variant="outline" onClick={onReset}>
            Reset filters
          </Button>
        </div>
      ) : null}
    </div>
  );
}
