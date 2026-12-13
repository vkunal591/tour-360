'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminRoleRecord, ENDPOINTS, SCOPE_LEVELS, ScopeLevel } from '@tour360/shared-contracts';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DateRangeValue } from '@/components/ui/DateRangePicker';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string | null;
  phone?: string | null;
  userType: 'customer' | 'staff' | 'guide';
  orgScopeLevel: string;
  status: string;
  createdAtUtc?: string;
}

export default function AdminUsersPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [inspectUser, setInspectUser] = useState<AdminUserRow | null>(null);
  const [assignTarget, setAssignTarget] = useState<AdminUserRow | null>(null);
  const [scopeLevel, setScopeLevel] = useState<ScopeLevel>('branch');
  const [branchId, setBranchId] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminUserRow[]>(ENDPOINTS.ADMIN.USERS)).data,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['admin', 'roles'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string; branchCode: string }>>(ENDPOINTS.ADMIN.BRANCHES))
        .data,
  });

  const assignMutation = useMutation({
    mutationFn: async () => {
      if (!assignTarget) return;
      await apiClient.patch(ENDPOINTS.ADMIN.STAFF_ROLES(assignTarget.id), {
        userId: assignTarget.id,
        roleIds: selectedRoleIds,
        scopeLevel,
        branchId: scopeLevel === 'branch' ? branchId || null : null,
      });
    },
    onSuccess: () => {
      setAssignTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      pushToast({ variant: 'success', message: 'Staff roles & scope updated cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (activeTab !== 'all' && u.userType !== activeTab) return false;
      if (statusFilter !== 'all' && u.status !== statusFilter) return false;
      const iso = String(u.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || u.fullName.toLowerCase().includes(q) || (u.email ?? '').toLowerCase().includes(q);
    });
  }, [users, activeTab, statusFilter, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Customers, Admin Staff &amp; Guides Directory
        </h1>
        <p className="text-xs text-text-muted">
          Unified directory across PostgreSQL `customers`, `admin_staff`, and standalone `guides` tables.
        </p>
      </div>

      <DataTableCard
        title="Platform Accounts"
        tabs={[
          { key: 'all', label: 'All Accounts' },
          { key: 'customer', label: 'Customers' },
          { key: 'staff', label: 'Admin Staff' },
          { key: 'guide', label: 'Tour Guides' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search name or email..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setStatusFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          <select
            aria-label="Status filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-text-secondary outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        }
      >
        <table className="w-full min-w-[620px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Account</th>
              <th className="px-4 py-3">Actor Table</th>
              <th className="px-4 py-3">Org Scope</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((u) => (
              <tr key={`${u.userType}-${u.id}`} className="hover:bg-elevated/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{u.fullName}</p>
                  <p className="text-[11px] text-text-muted">{u.email ?? u.phone ?? '—'}</p>
                </td>
                <td className="px-4 py-3 capitalize text-text-secondary">{u.userType}</td>
                <td className="px-4 py-3 capitalize text-text-secondary">{u.orgScopeLevel}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={u.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Account',
                        icon: 'eye',
                        onClick: () => setInspectUser(u),
                      },
                      {
                        label: 'Assign RBAC Roles & Scope',
                        icon: 'shieldCheck',
                        hidden: u.userType !== 'staff',
                        onClick: () => {
                          setScopeLevel((u.orgScopeLevel as ScopeLevel) || 'branch');
                          setSelectedRoleIds(roles[0]?.id ? [roles[0].id] : []);
                          setBranchId(branches[0]?.id ?? '');
                          setAssignTarget(u);
                        },
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      <ResponsiveDialog
        open={Boolean(assignTarget)}
        onClose={() => setAssignTarget(null)}
        title={`Assign Staff Roles · ${assignTarget?.fullName ?? ''}`}
        size="md"
        footer={
          <button
            type="button"
            disabled={selectedRoleIds.length === 0 || assignMutation.isPending}
            onClick={() => assignMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {assignMutation.isPending ? 'Saving...' : 'Save Staff Roles'}
          </button>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="font-semibold text-text-secondary">Org Scope Level</label>
              <select
                value={scopeLevel}
                onChange={(e) => setScopeLevel(e.target.value as ScopeLevel)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                {SCOPE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>{lvl.toUpperCase()}</option>
                ))}
              </select>
            </div>
            {scopeLevel === 'branch' && (
              <div>
                <label className="font-semibold text-text-secondary">Operating Branch</label>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
                >
                  <option value="">Select Branch...</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} ({b.branchCode})</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <p className="mb-2 font-semibold text-text-secondary">Select Roles</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {roles.map((r) => {
                const checked = selectedRoleIds.includes(r.id);
                return (
                  <label
                    key={r.id}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-canvas/40 px-3 py-2"
                  >
                    <span className="font-medium text-text-primary">{r.name}</span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedRoleIds((prev) =>
                          checked ? prev.filter((id) => id !== r.id) : [...prev, r.id],
                        )
                      }
                      className="h-4 w-4 accent-[#1677FF]"
                    />
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectUser)}
        onClose={() => setInspectUser(null)}
        title={inspectUser?.fullName ?? ''}
        size="sm"
      >
        {inspectUser && (
          <DetailGrid
            fields={[
              { label: 'ID', value: inspectUser.id, mono: true },
              { label: 'Actor Type', value: inspectUser.userType.toUpperCase() },
              { label: 'Email', value: inspectUser.email ?? '—' },
              { label: 'Scope', value: inspectUser.orgScopeLevel },
              { label: 'Status', value: <StatusBadge status={inspectUser.status} /> },
            ]}
            rawData={inspectUser}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}
