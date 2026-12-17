'use client';

import React, { useState } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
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
import { useBranchEmployeesQuery } from './employees.api';
import { EMPTY_EMPLOYEE_FORM, StaffRow } from './employees.model';
import { StaffCreateDialog } from './helpers/StaffCreateDialog';
import { StaffEditDialog } from './helpers/StaffEditRolesDialogs';

const BRANCH_EMP_COLUMNS: DataTableColumn<StaffRow>[] = [
  {
    key: 'employee',
    header: 'Employee',
    render: (emp) => (
      <>
        <p className="font-semibold text-text-primary">{emp.fullName}</p>
        <p className="text-[11px] text-text-muted">{emp.email} {emp.phone ? `· ${emp.phone}` : ''}</p>
      </>
    ),
  },
  {
    key: 'roles',
    header: 'Branch Roles',
    render: (emp) => (
      <div className="flex flex-wrap gap-1">
        {emp.roles.length === 0 ? (
          <span className="text-[11px] text-text-muted">Branch Staff</span>
        ) : (
          emp.roles.map((r) => (
            <span key={r.id} className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-medium text-text-secondary">
              {r.name}
            </span>
          ))
        )}
      </div>
    ),
  },
  { key: 'joined', header: 'Joined', className: 'text-text-muted', render: (emp) => (emp.createdAtUtc ? new Date(emp.createdAtUtc).toLocaleDateString() : '—') },
  { key: 'status', header: 'Status', render: (emp) => <StatusBadge status={emp.status} /> },
];

export function BranchEmployeesScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState();
  const [dialogMode, setDialogMode] = useState<'none' | 'create' | 'edit'>('none');
  const [inspectRow, setInspectRow] = useState<StaffRow | null>(null);
  const [editTarget, setEditTarget] = useState<StaffRow | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{ employee: StaffRow; nextStatus: 'active' | 'suspended' } | null>(null);
  const [form, setForm] = useState(EMPTY_EMPLOYEE_FORM);

  const { employees, isLoading, error, refetch } = useBranchEmployeesQuery(accessToken);

  const createMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.BRANCH.EMPLOYEES, {
      fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() || undefined, password: form.password || undefined,
    }),
    invalidateKeys: [['branch', 'employees']],
    successMessage: 'Branch employee added successfully.',
    onSuccess: () => { setDialogMode('none'); setForm(EMPTY_EMPLOYEE_FORM); },
  });

  const updateMutation = useToastMutation({
    mutationFn: (p: { id: string; payload: { fullName?: string; phone?: string; status?: 'active' | 'suspended' } }) =>
      apiClient.patch(ENDPOINTS.BRANCH.EMPLOYEE_DETAIL(p.id), p.payload),
    invalidateKeys: [['branch', 'employees']],
    successMessage: 'Branch employee updated.',
    onSuccess: () => { setDialogMode('none'); setEditTarget(null); setStatusConfirm(null); },
  });

  const filtered = useFilteredRows({
    rows: employees,
    searchQuery,
    getSearchValues: (e) => [e.fullName, e.email, e.roles.map((r) => r.name).join(' ')],
    predicate: (e) => activeTab === 'all' || e.status === activeTab,
  }, [activeTab]);

  const activeCount = employees.filter((e) => e.status === 'active').length;
  const suspendedCount = employees.filter((e) => e.status === 'suspended').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Branch Team &amp; Employees</h1>
          <p className="text-xs text-text-muted">Manage branch operators, dispatchers, and local support staff inside your branch scope.</p>
        </div>
        <AppButton icon="plus" onClick={() => { setForm(EMPTY_EMPLOYEE_FORM); setDialogMode('create'); }}>
          Add Branch Employee
        </AppButton>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard title="Total Team Members" value={String(employees.length)} deltaText="Branch-scoped team" icon="users" variant="blue" />
        <KpiStatCard title="Active Operators" value={String(activeCount)} deltaText="Enabled portal access" icon="check" variant="green" />
        <KpiStatCard title="Suspended" value={String(suspendedCount)} deltaText="Revoked access" positive={suspendedCount === 0} icon="shieldAlert" variant="amber" />
      </div>

      <DataTableCard
        title="Branch Staff Roster" subtitle="Employees assigned to your operating branch"
        tabs={[{ key: 'all', label: 'All Team', badgeCount: employees.length }, { key: 'active', label: 'Active', badgeCount: activeCount }, { key: 'suspended', label: 'Suspended', badgeCount: suspendedCount }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchValue={searchQuery} onSearchChange={setSearchQuery}
        searchPlaceholder="Search employee name, email, or role..." onReset={() => { setActiveTab('all'); resetFilters(); }}
        totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} emptyTitle="No branch employees found" emptyDescription="Add your first branch operator to delegate local booking and order fulfilment."
      >
        <DataTable
          rows={filtered} columns={BRANCH_EMP_COLUMNS} rowKey={(e) => e.id} page={page} pageSize={pageSize} minWidthClass="min-w-[680px]"
          rowActions={(emp) => [
            { label: 'Inspect Profile', icon: 'eye', onClick: () => setInspectRow(emp) },
            { label: 'Edit Details', icon: 'sliders', onClick: () => { setEditTarget(emp); setForm({ ...EMPTY_EMPLOYEE_FORM, fullName: emp.fullName, phone: emp.phone ?? '' }); setDialogMode('edit'); } },
            { label: emp.status === 'active' ? 'Suspend Employee' : 'Reactivate Employee', icon: emp.status === 'active' ? 'xCircle' : 'check', variant: emp.status === 'active' ? 'danger' : 'success', onClick: () => setStatusConfirm({ employee: emp, nextStatus: emp.status === 'active' ? 'suspended' : 'active' }) },
          ]}
        />
      </DataTableCard>

      <StaffCreateDialog open={dialogMode === 'create'} title="Add Branch Employee" submitLabel={createMutation.isPending ? 'Saving...' : 'Create Employee'} form={form} isPending={createMutation.isPending} onClose={() => setDialogMode('none')} onChange={setForm} onSubmit={() => createMutation.mutate()} />
      <StaffEditDialog open={dialogMode === 'edit'} target={editTarget} form={form} isPending={updateMutation.isPending} onClose={() => setDialogMode('none')} onChange={setForm} onSave={() => editTarget && updateMutation.mutate({ id: editTarget.id, payload: { fullName: form.fullName.trim(), phone: form.phone.trim() || undefined } })} />

      <ConfirmDialog open={Boolean(statusConfirm)} onClose={() => setStatusConfirm(null)} onConfirm={() => statusConfirm && updateMutation.mutate({ id: statusConfirm.employee.id, payload: { status: statusConfirm.nextStatus } })} title={`${statusConfirm?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Employee · ${statusConfirm?.employee.fullName ?? ''}`} description="Controls whether this employee can sign into the Branch Portal." confirmLabel={statusConfirm?.nextStatus === 'suspended' ? 'Suspend Employee' : 'Reactivate Employee'} variant={statusConfirm?.nextStatus === 'suspended' ? 'danger' : 'primary'} isPending={updateMutation.isPending} />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={(emp) => `Employee Details · ${emp.fullName}`}
        fields={(emp) => [
          { label: 'Full Name', value: emp.fullName },
          { label: 'Email', value: emp.email },
          { label: 'Phone', value: emp.phone ?? '—' },
          { label: 'Roles', value: emp.roles.map((r) => r.name).join(', ') || 'Branch Staff' },
          { label: 'Status', value: <StatusBadge status={emp.status} /> },
        ]}
      />
    </div>
  );
}
