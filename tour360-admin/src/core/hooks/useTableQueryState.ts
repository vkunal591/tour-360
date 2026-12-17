'use client';

import { useCallback, useState } from 'react';
import type { DateRangeValue } from '@/components/ui/DateRangePicker';

interface TableQueryStateOptions {
  initialTab?: string;
  initialStatus?: string;
  initialPageSize?: number;
}

export function useTableQueryState(options?: TableQueryStateOptions) {
  const initialTab = options?.initialTab ?? 'all';
  const initialStatus = options?.initialStatus ?? 'all';
  const initialPageSize = options?.initialPageSize ?? 10;

  const [activeTab, setActiveTabState] = useState(initialTab);
  const [searchQuery, setSearchQueryState] = useState('');
  const [statusFilter, setStatusFilterState] = useState(initialStatus);
  const [dateRange, setDateRangeState] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const setActiveTab = useCallback((next: string) => {
    setActiveTabState(next);
    setPage(1);
  }, []);

  const setSearchQuery = useCallback((next: string) => {
    setSearchQueryState(next);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((next: string) => {
    setStatusFilterState(next);
    setPage(1);
  }, []);

  const setDateRange = useCallback((next: DateRangeValue) => {
    setDateRangeState(next);
    setPage(1);
  }, []);

  const setPageSize = useCallback((next: number) => {
    setPageSizeState(next);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setActiveTabState(initialTab);
    setSearchQueryState('');
    setStatusFilterState(initialStatus);
    setDateRangeState({ from: '', to: '' });
    setPage(1);
  }, [initialStatus, initialTab]);

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    dateRange,
    setDateRange,
    page,
    setPage,
    pageSize,
    setPageSize,
    resetFilters,
  };
}
