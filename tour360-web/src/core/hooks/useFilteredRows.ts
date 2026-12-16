'use client';

import { useMemo } from 'react';

interface FilterRowsOptions<T> {
  rows: T[];
  searchQuery?: string;
  getSearchValues?: (row: T) => Array<string | number | undefined | null>;
  predicate?: (row: T) => boolean;
}

export function useFilteredRows<T>(
  options: FilterRowsOptions<T>,
  deps: unknown[] = [],
): T[] {
  return useMemo(() => {
    const q = (options.searchQuery ?? '').trim().toLowerCase();
    return options.rows.filter((row) => {
      if (options.predicate && !options.predicate(row)) return false;
      if (q && options.getSearchValues) {
        return options.getSearchValues(row).some((val) => String(val ?? '').toLowerCase().includes(q));
      }
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.rows, options.searchQuery, ...deps]);
}
