'use client';

import { useCallback, useState } from 'react';

interface TableQueryStateOptions {
  initialTab?: string;
  initialStatus?: string;
  initialPageSize?: number;
}

export function useTableQueryState(options: TableQueryStateOptions = {}) {
  const {
    initialTab = 'all',
    initialStatus = 'all',
    initialPageSize = 10,
  } = options;

  const [activeTab, setActiveTabState] = useState(initialTab);
  const [searchQuery, setSearchQueryState] = useState('');
  const [statusFilter, setStatusFilterState] = useState(initialStatus);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);

  const setActiveTab = useCallback((nextTab: string) => {
    setActiveTabState(nextTab);
    setPage(1);
  }, []);

  const setSearchQuery = useCallback((nextQuery: string) => {
    setSearchQueryState(nextQuery);
    setPage(1);
  }, []);

  const setStatusFilter = useCallback((nextStatus: string) => {
    setStatusFilterState(nextStatus);
    setPage(1);
  }, []);

  const setPageSize = useCallback((nextSize: number) => {
    setPageSizeState(nextSize);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearchQueryState('');
    setStatusFilterState(initialStatus);
    setPage(1);
  }, [initialStatus]);

  return {
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    pageSize,
    setPageSize,
    resetFilters,
  };
}
