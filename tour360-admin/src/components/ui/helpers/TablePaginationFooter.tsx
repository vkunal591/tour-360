'use client';

import React from 'react';
import { AppIcon } from '../AppIcon';

interface TablePaginationFooterProps {
  totalItems?: number;
  pageSize: number;
  safePage: number;
  totalPages: number;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  footerExtra?: React.ReactNode;
}

export function TablePaginationFooter({
  totalItems,
  pageSize,
  safePage,
  totalPages,
  onPageChange,
  onPageSizeChange,
  footerExtra,
}: TablePaginationFooterProps) {
  const totalCount = totalItems ?? 0;
  const startIdx = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalCount, safePage * pageSize);
  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).slice(
    Math.max(0, safePage - 3),
    Math.max(5, safePage + 2),
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-3 text-text-muted">
        {totalItems !== undefined && (
          <span>
            Showing <span className="font-semibold text-text-primary">{startIdx}</span>–
            <span className="font-semibold text-text-primary">{endIdx}</span> of{' '}
            <span className="font-semibold text-text-primary">{totalCount}</span>
          </span>
        )}
        {onPageSizeChange && (
          <label className="inline-flex items-center gap-1.5">
            <span>Rows:</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange?.(1);
              }}
              className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-xs font-medium text-text-primary outline-none"
            >
              {[5, 10, 25, 50].map((sz) => (
                <option key={sz} value={sz}>
                  {sz}
                </option>
              ))}
            </select>
          </label>
        )}
        {footerExtra}
      </div>

      {onPageChange && totalItems !== undefined && totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-elevated disabled:opacity-40"
          >
            <AppIcon name="chevronLeft" size={13} />
            <span>Prev</span>
          </button>
          {pageNumbers.map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              className={`h-7 min-w-[28px] rounded-lg px-2 text-xs font-semibold transition ${
                num === safePage
                  ? 'bg-primary text-white'
                  : 'border border-border bg-surface text-text-secondary hover:bg-elevated'
              }`}
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-text-secondary hover:bg-elevated disabled:opacity-40"
          >
            <span>Next</span>
            <AppIcon name="chevronRight" size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
