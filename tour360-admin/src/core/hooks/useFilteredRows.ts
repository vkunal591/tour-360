'use client';

import { useMemo } from 'react';
import type { DateRangeValue } from '@/components/ui/DateRangePicker';

interface FilterRowsOptions<T> {
  rows: T[];
  searchQuery?: string;
  getSearchValues?: (row: T) => Array<string | number | undefined | null>;
  dateRange?: DateRangeValue;
  getDate?: (row: T) => string | undefined | null;
  predicate?: (row: T) => boolean;
}

function filterRows<T>({
  rows,
  searchQuery = '',
  getSearchValues,
  dateRange,
  getDate,
  predicate,
}: FilterRowsOptions<T>): T[] {
  const q = searchQuery.trim().toLowerCase();

  return rows.filter((row) => {
    if (predicate && !predicate(row)) return false;

    if (dateRange && getDate) {
      const iso = String(getDate(row) ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
    }

    if (q && getSearchValues) {
      const matches = getSearchValues(row).some((val) =>
        String(val ?? '').toLowerCase().includes(q),
      );
      if (!matches) return false;
    }

    return true;
  });
}

export function useFilteredRows<T>(
  options: FilterRowsOptions<T>,
  deps: unknown[] = [],
): T[] {
  return useMemo(
    () => filterRows(options),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [options.rows, options.searchQuery, options.dateRange?.from, options.dateRange?.to, ...deps],
  );
}
