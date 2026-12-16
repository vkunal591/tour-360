'use client';

import React from 'react';
import { AppIcon } from '../AppIcon';

interface CustomerTablePaginationProps {
  totalItems?: number;
  startItem: number;
  endItem: number;
  pageSize: number;
  clampedPage: number;
  totalPages: number;
  onPageChange?: (nextPage: number) => void;
  onPageSizeChange?: (nextSize: number) => void;
  footerExtra?: React.ReactNode;
}

export function CustomerTablePagination({
  totalItems,
  startItem,
  endItem,
  pageSize,
  clampedPage,
  totalPages,
  onPageChange,
  onPageSizeChange,
  footerExtra,
}: CustomerTablePaginationProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-elevated/55 px-5 py-3 text-xs text-text-muted">
      <div className="flex items-center gap-3">
        {totalItems !== undefined && (
          <span>
            Showing <strong className="font-mono text-text-primary">{startItem}</strong>–
            <strong className="font-mono text-text-primary">{endItem}</strong> of{' '}
            <strong className="font-mono text-text-primary">{totalItems}</strong>
          </span>
        )}
        {footerExtra}
      </div>

      {onPageChange && totalItems !== undefined && (
        <div className="flex items-center gap-2">
          {onPageSizeChange && (
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                onPageSizeChange(Number(e.target.value));
                onPageChange(1);
              }}
              className="rounded-lg border border-border bg-canvas/70 px-2 py-1 text-xs text-text-primary outline-none"
            >
              {[5, 10, 25].map((sz) => (
                <option key={sz} value={sz}>
                  {sz} / page
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            disabled={clampedPage <= 1}
            onClick={() => onPageChange(clampedPage - 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas/60 text-text-primary transition hover:border-primary/40 disabled:opacity-40"
            aria-label="Previous page"
          >
            <AppIcon name="chevronLeft" size={14} />
          </button>
          <span className="px-1 font-mono font-semibold text-text-primary">
            {clampedPage}/{totalPages}
          </span>
          <button
            type="button"
            disabled={clampedPage >= totalPages}
            onClick={() => onPageChange(clampedPage + 1)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas/60 text-text-primary transition hover:border-primary/40 disabled:opacity-40"
            aria-label="Next page"
          >
            <AppIcon name="chevronRight" size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
