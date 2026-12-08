import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatNumber } from '../utils/invoiceEngine';

interface PaginationProps {
  total: number;
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  total,
  page,
  size,
  onPageChange,
  onSizeChange,
}) => {
  if (total <= 12) return null;

  const totalPages = Math.max(1, Math.ceil(total / size));
  const current = Math.min(Math.max(1, page), totalPages);
  const start = (current - 1) * size + 1;
  const end = Math.min(total, current * size);

  const pageNumbers = Array.from(
    new Set([1, totalPages, current - 1, current, current + 1]),
  )
    .filter((p) => p >= 1 && p <= totalPages)
    .sort((a, b) => a - b);

  return (
    <nav
      aria-label="Pagination"
      className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 sm:gap-3 lg:mt-6 lg:gap-4 lg:pt-4 dark:border-slate-800"
    >
      <div className="order-1 text-[11px] text-slate-500 tabular-nums lg:text-xs dark:text-slate-400">
        Showing{' '}
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(start)}–{formatNumber(end)}
        </strong>{' '}
        of{' '}
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(total)}
        </strong>
      </div>

      <div className="order-3 flex w-full max-w-full flex-wrap items-center justify-center gap-0.5 sm:order-2 sm:w-auto sm:gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current === 1}
          aria-label="Previous page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-40 disabled:hover:border-slate-200 sm:h-8 sm:w-8 sm:rounded-lg lg:h-9 lg:w-9 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ChevronLeft className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
        </button>

        {pageNumbers.map((p, idx) => {
          const prev = pageNumbers[idx - 1];
          const showEllipsis = prev && p - prev > 1;
          const isCurrent = p === current;
          return (
            <React.Fragment key={p}>
              {showEllipsis && (
                <span aria-hidden="true" className="px-0.5 text-[11px] text-slate-400 lg:px-1.5 lg:text-xs">
                  …
                </span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Page ${p}`}
                className={`inline-flex h-7 min-w-[26px] items-center justify-center rounded-md border px-1.5 font-mono text-[11px] font-semibold tabular-nums transition-colors sm:h-8 sm:min-w-[30px] sm:rounded-lg sm:px-2 lg:h-9 lg:min-w-[36px] lg:px-2.5 lg:text-xs ${
                  isCurrent
                    ? 'border-[#162d4c] bg-[#162d4c] text-white dark:border-blue-500 dark:bg-blue-500 dark:text-slate-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600'
                }`}
              >
                {p}
              </button>
            </React.Fragment>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(current + 1)}
          disabled={current === totalPages}
          aria-label="Next page"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-40 disabled:hover:border-slate-200 sm:h-8 sm:w-8 sm:rounded-lg lg:h-9 lg:w-9 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ChevronRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
        </button>
      </div>

      <div className="order-2 sm:order-3">
        <select
          aria-label="Rows per page"
          value={size}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          className="h-7 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 focus:border-[#162d4c] focus:outline-none sm:h-8 sm:rounded-lg sm:px-2.5 lg:h-9 lg:px-3 lg:text-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value={12}>12 per page</option>
          <option value={24}>24 per page</option>
          <option value={48}>48 per page</option>
        </select>
      </div>
    </nav>
  );
};
