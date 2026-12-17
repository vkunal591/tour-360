'use client';

import React, { useMemo, useState } from 'react';
import { AppIcon } from './AppIcon';
import { paginateRows } from './DataTableCard';
import { RowActionItem, RowActionMenu } from './RowActionMenu';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  className?: string;
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  page?: number;
  pageSize?: number;
  minWidthClass?: string;
  rowActions?: (row: T) => RowActionItem[];
  onRowClick?: (row: T) => void;
  actionsHeader?: string;
}

export function DataTable<T>({
  rows, columns, rowKey, page, pageSize, minWidthClass = 'min-w-[660px]',
  rowActions, onRowClick, actionsHeader = 'Actions',
}: DataTableProps<T>) {
  const [sortState, setSortState] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);

  const sortedRows = useMemo(() => {
    if (!sortState) return rows;
    const col = columns.find((c) => c.key === sortState.key);
    if (!col?.sortValue) return rows;
    const getVal = col.sortValue;
    return [...rows].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv));
      return sortState.dir === 'asc' ? cmp : -cmp;
    });
  }, [rows, columns, sortState]);

  const visibleRows =
    page !== undefined && pageSize !== undefined ? paginateRows(sortedRows, page, pageSize) : sortedRows;

  const toggleSort = (key: string) => {
    setSortState((cur) => {
      if (!cur || cur.key !== key) return { key, dir: 'asc' };
      return cur.dir === 'asc' ? { key, dir: 'desc' } : null;
    });
  };

  return (
    <table className={`w-full ${minWidthClass} text-left text-xs`}>
      <thead className="border-b border-border bg-subtle text-[10px] font-extrabold uppercase tracking-[0.07em] text-text-muted">
        <tr>
          {columns.map((col) => {
            const activeSort = sortState?.key === col.key ? sortState.dir : null;
            const ariaSort = col.sortValue ? (activeSort === 'asc' ? 'ascending' : activeSort === 'desc' ? 'descending' : 'none') : undefined;
            return (
              <th key={col.key} aria-sort={ariaSort} className={`px-4 py-3 ${col.align === 'right' ? 'text-right' : ''} ${col.className ?? ''}`}>
                {col.sortValue ? (
                  <button
                    type="button"
                    onClick={() => toggleSort(col.key)}
                    className={`inline-flex items-center gap-1 transition hover:text-text-primary ${activeSort ? 'text-primary' : ''}`}
                  >
                    <span>{col.header}</span>
                    <AppIcon name={activeSort === 'desc' ? 'chevronDown' : 'chevronRight'} size={11} className={activeSort ? 'opacity-100' : 'opacity-35'} />
                  </button>
                ) : col.header}
              </th>
            );
          })}
          {rowActions && (
            <th className="sticky right-0 bg-subtle px-4 py-3 text-right shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.08)]">
              {actionsHeader}
            </th>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-border/60">
        {visibleRows.map((row) => (
          <tr
            key={rowKey(row)}
            tabIndex={onRowClick ? 0 : undefined}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            onKeyDown={onRowClick ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onRowClick(row);
              }
            } : undefined}
            className={onRowClick ? 'cursor-pointer hover:bg-primary/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30' : 'hover:bg-primary/[0.025]'}
          >
            {columns.map((col) => (
              <td key={col.key} className={`px-4 py-3.5 ${col.align === 'right' ? 'text-right' : ''} ${col.className ?? ''}`}>
                {col.render(row)}
              </td>
            ))}
            {rowActions && (
              <td
                onClick={(e) => e.stopPropagation()}
                className="sticky right-0 bg-surface/95 px-4 py-3 text-right shadow-[-6px_0_10px_-6px_rgba(15,23,42,0.06)] backdrop-blur-[2px]"
              >
                <RowActionMenu actions={rowActions(row)} />
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
