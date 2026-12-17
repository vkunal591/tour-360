'use client';

import React, { useMemo, useState } from 'react';
import { ENDPOINTS, ScopeLevel } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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
import { useAdminEmployeesQueries } from './employees.api';
import { EMPTY_EMPLOYEE_FORM, StaffRow } from './employees.model';
import { StaffCreateDialog } from './helpers/StaffCreateDialog';
import { StaffEditDialog, StaffRolesDialog } from './helpers/StaffEditRolesDialogs';

const STAFF_COLUMNS: DataTableColumn<StaffRow>[] = [
  {
    key: 'employee',
    header: 'Employee',
    render: (s) => (
      <>
        <p className="font-semibold text-text-primary">{s.fullName}</p>
        <p className="text-[11px] text-text-muted">{s.email} {s.phone ? `· ${s.phone}` : ''}</p>
      </>
    ),
  },
  {
    key: 'scope',
    header: 'Scope & Branch',
    className: 'text-text-secondary',
    render: (s) => (
      <>
        <span className="capitalize">{s.orgScopeLevel}</span>
        {s.branch ? ` · ${s.branch.name} (${s.branch.branchCode})` : ''}
      </>
    ),
  },
  {
    key: 'roles',
    header: 'Assigned Roles',
    render: (s) => (
      <div className="flex flex-wrap gap-1">
        {s.roles.length === 0 ? (
          <span className="text-[11px] text-text-muted">Unassigned</span>
        ) : (
          s.roles.map((r) => (
            <span key={r.id} className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-medium text-text-secondary">
              {r.name}
            </span>
          ))
        )}
      </div>
    ),
  },
  { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
];

export function AdminEmployeesScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();
  const [dialogMode, setDialogMode] = useState<'none' | 'create' | 'edit' | 'roles'>('none');
  const [inspectRow, setInspectRow] = useState<StaffRow | null>(null);
  const [editTarget, setEditTarget] = useState<StaffRow | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{ staff: StaffRow; nextStatus: 'active' | 'suspended' } | null>(null);
  const [form, setForm] = useState(EMPTY_EMPLOYEE_FORM);

  const { staffList, isLoading, error, refetch, roles, branches, geoNodes } = useAdminEmployeesQueries(accessToken);

  const createMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.ADMIN.STAFF, {
      fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined,
      password: form.password || undefined, orgScopeLevel: form.orgScopeLevel,
      branchId: form.orgScopeLevel === 'branch' && form.branchId ? form.branchId : undefined,
      countryId: form.orgScopeLevel === 'country' && form.countryId ? form.countryId : undefined,
      stateId: form.orgScopeLevel === 'state' && form.stateId ? form.stateId : undefined,
      cityId: form.orgScopeLevel === 'city' && form.cityId ? form.cityId : undefined,
      roleIds: form.roleIds.length > 0 ? form.roleIds : undefined,
    }),
    invalidateKeys: [['admin', 'staff']],
    successMessage: 'Staff member provisioned successfully.',
    onSuccess: () => { setDialogMode('none'); setForm(EMPTY_EMPLOYEE_FORM); },
  });

  const updateMutation = useToastMutation({
    mutationFn: (p: { id: string; payload: { fullName?: string; phone?: string; status?: 'active' | 'suspended'; orgScopeLevel?: ScopeLevel; branchId?: string | null } }) =>
      apiClient.patch(ENDPOINTS.ADMIN.STAFF_DETAIL(p.id), p.payload),
    invalidateKeys: [['admin', 'staff']],
    successMessage: 'Staff profile updated.',
    onSuccess: () => { setDialogMode('none'); setEditTarget(null); setStatusConfirm(null); },
  });

  const rolesMutation = useToastMutation({
    mutationFn: async () => {
      if (!editTarget) return;
      await apiClient.patch(ENDPOINTS.ADMIN.STAFF_ROLES(editTarget.id), { userId: editTarget.id, roleIds: form.roleIds, scopeLevel: form.orgScopeLevel, branchId: form.orgScopeLevel === 'branch' ? form.branchId || null : null });
    },
    invalidateKeys: [['admin', 'staff']],
    successMessage: 'Staff roles & scope updated cleanly.',
    onSuccess: () => { setDialogMode('none'); setEditTarget(null); },
  });

  const filtered = useFilteredRows({
    rows: staffList,
    searchQuery,
    dateRange,
    getDate: (s) => s.createdAtUtc,
    getSearchValues: (s) => [s.fullName, s.email, s.branch?.name, s.roles.map((r) => r.name).join(' ')],
    predicate: (s) => {
      if (activeTab === 'global') return s.orgScopeLevel === 'global';
      if (activeTab === 'regional') return ['country', 'state', 'city'].includes(s.orgScopeLevel ?? '');
      if (activeTab === 'branch') return s.orgScopeLevel === 'branch';
      return true;
    },
  }, [activeTab]);

  const { globalCount, regionalCount, branchStaffCount } = useMemo(() => ({
    globalCount: staffList.filter((s) => s.orgScopeLevel === 'global').length,
    regionalCount: staffList.filter((s) => ['country', 'state', 'city'].includes(s.orgScopeLevel ?? '')).length,
    branchStaffCount: staffList.filter((s) => s.orgScopeLevel === 'branch').length,
  }), [staffList]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Employees &amp; Internal Staff</h1>
          <p className="text-xs text-text-muted">Onboard Head Office admins, regional managers, and branch employees with RBAC scope bindings.</p>
        </div>
        <AppButton icon="plus" onClick={() => { setForm(EMPTY_EMPLOYEE_FORM); setDialogMode('create'); }}>
          Add Staff / Employee
        </AppButton>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard title="Total Employees" value={String(staffList.length)} deltaText="All internal staff" icon="users" variant="blue" />
        <KpiStatCard title="Head Office & Regional" value={String(globalCount + regionalCount)} deltaText={`${globalCount} global · ${regionalCount} regional`} icon="globe" variant="purple" />
        <KpiStatCard title="Branch-Scoped Employees" value={String(branchStaffCount)} deltaText="Assigned to branches" icon="building" variant="green" />
      </div>

      <DataTableCard
        title="Staff Roster" subtitle="Admin, regional, and branch staff accounts"
        tabs={[{ key: 'all', label: 'All Staff', badgeCount: staffList.length }, { key: 'global', label: 'Head Office', badgeCount: globalCount }, { key: 'regional', label: 'Regional', badgeCount: regionalCount }, { key: 'branch', label: 'Branch Staff', badgeCount: branchStaffCount }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchValue={searchQuery} onSearchChange={setSearchQuery}
        searchPlaceholder="Search staff name, email, role, or branch..." dateRange={dateRange} onDateRangeChange={setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} emptyTitle="No staff members matched" emptyDescription="Create an employee or adjust your active scope filter."
      >
        <DataTable
          rows={filtered} columns={STAFF_COLUMNS} rowKey={(s) => s.id} page={page} pageSize={pageSize} minWidthClass="min-w-[740px]"
          rowActions={(s) => [
            { label: 'Inspect Profile', icon: 'eye', onClick: () => setInspectRow(s) },
            { label: 'Edit Profile & Scope', icon: 'sliders', onClick: () => { setEditTarget(s); setForm({ ...EMPTY_EMPLOYEE_FORM, fullName: s.fullName, phone: s.phone ?? '', orgScopeLevel: s.orgScopeLevel ?? 'global', branchId: s.branchId ?? '' }); setDialogMode('edit'); } },
            { label: 'Manage Roles', icon: 'shieldCheck', onClick: () => { setEditTarget(s); setForm({ ...EMPTY_EMPLOYEE_FORM, orgScopeLevel: s.orgScopeLevel ?? 'global', branchId: s.branchId ?? '', roleIds: s.roles.map((r) => r.id) }); setDialogMode('roles'); } },
            { label: s.status === 'active' ? 'Suspend Staff' : 'Reactivate Staff', icon: s.status === 'active' ? 'xCircle' : 'check', variant: s.status === 'active' ? 'danger' : 'success', onClick: () => setStatusConfirm({ staff: s, nextStatus: s.status === 'active' ? 'suspended' : 'active' }) },
          ]}
        />
      </DataTableCard>

      <StaffCreateDialog open={dialogMode === 'create'} title="Add New Staff / Employee" submitLabel={createMutation.isPending ? 'Provisioning...' : 'Create Staff Account'} form={form} showScopeAndRoles branches={branches} geoNodes={geoNodes} roles={roles} isPending={createMutation.isPending} onClose={() => setDialogMode('none')} onChange={setForm} onSubmit={() => createMutation.mutate()} />
      <StaffEditDialog open={dialogMode === 'edit'} target={editTarget} form={form} showScopeFields branches={branches} isPending={updateMutation.isPending} onClose={() => setDialogMode('none')} onChange={setForm} onSave={() => editTarget && updateMutation.mutate({ id: editTarget.id, payload: { fullName: form.fullName.trim(), phone: form.phone.trim() || undefined, orgScopeLevel: form.orgScopeLevel, branchId: form.orgScopeLevel === 'branch' ? form.branchId || null : null } })} />
      <StaffRolesDialog open={dialogMode === 'roles'} target={editTarget} roles={roles} selectedRoleIds={form.roleIds} isPending={rolesMutation.isPending} onClose={() => setDialogMode('none')} onChangeRoleIds={(roleIds) => setForm({ ...form, roleIds })} onSave={() => rolesMutation.mutate()} />

      <ConfirmDialog open={Boolean(statusConfirm)} onClose={() => setStatusConfirm(null)} onConfirm={() => statusConfirm && updateMutation.mutate({ id: statusConfirm.staff.id, payload: { status: statusConfirm.nextStatus } })} title={`${statusConfirm?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Staff · ${statusConfirm?.staff.fullName ?? ''}`} description="Suspending immediately revokes dashboard & API access for this staff member." confirmLabel={statusConfirm?.nextStatus === 'suspended' ? 'Suspend Staff' : 'Reactivate Staff'} variant={statusConfirm?.nextStatus === 'suspended' ? 'danger' : 'primary'} isPending={updateMutation.isPending} />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={(s) => `Staff Profile · ${s.fullName}`}
        fields={(s) => [
          { label: 'Full Name', value: s.fullName },
          { label: 'Email', value: s.email },
          { label: 'Phone', value: s.phone ?? '—' },
          { label: 'Scope Level', value: s.orgScopeLevel ?? '—' },
          { label: 'Branch', value: s.branch ? `${s.branch.name} (${s.branch.branchCode})` : 'Head Office / Regional' },
          { label: 'Roles', value: s.roles.map((r) => r.name).join(', ') || 'None' },
          { label: 'Status', value: <StatusBadge status={s.status} /> },
        ]}
      />
    </div>
  );
}
