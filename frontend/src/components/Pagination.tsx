import { PaginationMeta } from '../types/api.ts';
import { Button } from './Button.tsx';

export interface PaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ pagination, onPageChange }: PaginationProps) {
  if (pagination.totalPages <= 1) {
    return null;
  }

  return (
    <nav
      aria-label="Pagination"
      className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-ink/10 pt-5 sm:flex-row"
    >
      <p className="text-sm text-ink/70">
        {`Page ${pagination.page} of ${pagination.totalPages} (${pagination.totalItems} total)`}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          disabled={!pagination.hasPrevPage}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          disabled={!pagination.hasNextPage}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
