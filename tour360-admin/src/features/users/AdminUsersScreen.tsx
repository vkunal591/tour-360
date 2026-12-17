'use client';

import React, { useState } from 'react';
import { ENDPOINTS, ScopeLevel } from '@tour360/shared-contracts';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminUsersDirectoryQueries } from './users.api';
import type { DirectoryUserRow } from './users.model';
import { AssignStaffRolesDialog } from './helpers/DirectoryUserDialogs';

const USER_COLUMNS: DataTableColumn<DirectoryUserRow>[] = [
  {
    key: 'account',
    header: 'Account',
    render: (u) => (
      <>
        <p className="font-semibold text-text-primary">{u.fullName}</p>
        <p className="text-[11px] text-text-muted">{u.email ?? u.phone ?? '—'}</p>
      </>
    ),
  },
  { key: 'actor', header: 'Actor Table', className: 'capitalize text-text-secondary', render: (u) => u.userType },
  { key: 'scope', header: 'Org Scope', className: 'capitalize text-text-secondary', render: (u) => u.orgScopeLevel },
  { key: 'status', header: 'Status', render: (u) => <StatusBadge status={u.status} /> },
];

export function AdminUsersScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();

  const [inspectUser, setInspectUser] = useState<DirectoryUserRow | null>(null);
  const [assignTarget, setAssignTarget] = useState<DirectoryUserRow | null>(null);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);
  const [scopeLevel, setScopeLevel] = useState<ScopeLevel>('branch');
  const [branchId, setBranchId] = useState('');

  const { users, isLoading, error, refetch, roles, branches } = useAdminUsersDirectoryQueries(accessToken);

  const assignMutation = useToastMutation({
    mutationFn: async () => {
      if (!assignTarget) return;
      await apiClient.patch(ENDPOINTS.ADMIN.STAFF_ROLES(assignTarget.id), {
        userId: assignTarget.id, roleIds: selectedRoleIds, scopeLevel, branchId: scopeLevel === 'branch' ? branchId || null : null,
      });
    },
    invalidateKeys: [['admin', 'users']],
    successMessage: 'Staff roles & scope updated cleanly.',
    onSuccess: () => setAssignTarget(null),
  });

  const filtered = useFilteredRows({
    rows: users,
    searchQuery,
    dateRange,
    getDate: (u) => u.createdAtUtc,
    getSearchValues: (u) => [u.fullName, u.email],
    predicate: (u) => (activeTab === 'all' || u.userType === activeTab) && (statusFilter === 'all' || u.status === statusFilter),
  }, [activeTab, statusFilter]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">Customers, Admin Staff &amp; Guides Directory</h1>
        <p className="text-xs text-text-muted">Unified directory across PostgreSQL `customers`, `admin_staff`, and standalone `guides` tables.</p>
      </div>

      <DataTableCard
        title="Platform Accounts"
        tabs={[{ key: 'all', label: 'All Accounts' }, { key: 'customer', label: 'Customers' }, { key: 'staff', label: 'Admin Staff' }, { key: 'guide', label: 'Tour Guides' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search name or email..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={[{ key: 'status', ariaLabel: 'Status filter', value: statusFilter, onChange: setStatusFilter, options: [{ value: 'all', label: 'All Statuses' }, { value: 'active', label: 'Active' }, { value: 'suspended', label: 'Suspended' }] }]}
      >
        <DataTable
          rows={filtered} columns={USER_COLUMNS} rowKey={(u) => `${u.userType}-${u.id}`} page={page} pageSize={pageSize} minWidthClass="min-w-[620px]"
          rowActions={(u) => [
            { label: 'Inspect Account', icon: 'eye', onClick: () => setInspectUser(u) },
            {
              label: 'Assign RBAC Roles & Scope',
              icon: 'shieldCheck',
              hidden: u.userType !== 'staff',
              onClick: () => {
                setScopeLevel((u.orgScopeLevel as ScopeLevel) || 'branch');
                setSelectedRoleIds(u.staffRoles?.length ? u.staffRoles.map((r) => r.roleId) : roles[0]?.id ? [roles[0].id] : []);
                setBranchId(u.branchId ?? branches[0]?.id ?? '');
                setAssignTarget(u);
              },
            },
          ]}
        />
      </DataTableCard>

      <AssignStaffRolesDialog
        target={assignTarget} roles={roles} branches={branches} selectedRoleIds={selectedRoleIds}
        scopeLevel={scopeLevel} branchId={branchId} isPending={assignMutation.isPending}
        onClose={() => setAssignTarget(null)} onChangeScope={setScopeLevel} onChangeBranchId={setBranchId}
        onToggleRole={(roleId) => setSelectedRoleIds((prev) => prev.includes(roleId) ? prev.filter((id) => id !== roleId) : [...prev, roleId])}
        onSave={() => assignMutation.mutate()}
      />

      <InspectRecordDialog
        item={inspectUser}
        onClose={() => setInspectUser(null)}
        size="sm"
        title={(u) => u.fullName}
        fields={(u) => [
          { label: 'ID', value: u.id, mono: true },
          { label: 'Actor Type', value: u.userType.toUpperCase() },
          { label: 'Email', value: u.email ?? '—' },
          { label: 'Scope', value: u.orgScopeLevel },
          { label: 'Status', value: <StatusBadge status={u.status} /> },
        ]}
      />
    </div>
  );
}
