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
      className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800"
    >
      <div className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
        Showing{' '}
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(start)}–{formatNumber(end)}
        </strong>{' '}
        of{' '}
        <strong className="font-semibold text-slate-900 dark:text-slate-100">
          {formatNumber(total)}
        </strong>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(current - 1)}
          disabled={current === 1}
          aria-label="Previous page"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-40 disabled:hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pageNumbers.map((p, idx) => {
          const prev = pageNumbers[idx - 1];
          const showEllipsis = prev && p - prev > 1;
          const isCurrent = p === current;
          return (
            <React.Fragment key={p}>
              {showEllipsis && (
                <span aria-hidden="true" className="px-1.5 text-xs text-slate-400">
                  …
                </span>
              )}
              <button
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={isCurrent ? 'page' : undefined}
                aria-label={`Page ${p}`}
                className={`inline-flex h-9 min-w-[36px] items-center justify-center rounded-lg border px-2.5 font-mono text-xs font-semibold tabular-nums transition-colors ${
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
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:border-slate-400 disabled:opacity-40 disabled:hover:border-slate-200 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div>
        <select
          aria-label="Rows per page"
          value={size}
          onChange={(e) => onSizeChange(Number(e.target.value))}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#162d4c] focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <option value={12}>12 per page</option>
          <option value={24}>24 per page</option>
          <option value={48}>48 per page</option>
        </select>
      </div>
    </nav>
  );
};
