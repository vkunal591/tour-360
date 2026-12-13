'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface BranchEmployeeRow {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  status: 'active' | 'suspended';
  createdAtUtc: string;
  roles: Array<{ id: string; slug: string; name: string }>;
}

export default function BranchEmployeesPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [dialogMode, setDialogMode] = useState<'none' | 'create' | 'edit'>('none');
  const [inspectRow, setInspectRow] = useState<BranchEmployeeRow | null>(null);
  const [editTarget, setEditTarget] = useState<BranchEmployeeRow | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    employee: BranchEmployeeRow;
    nextStatus: 'active' | 'suspended';
  } | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['branch', 'employees'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchEmployeeRow[]>(ENDPOINTS.BRANCH.EMPLOYEES)).data,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.BRANCH.EMPLOYEES, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password: password || undefined,
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      setFullName('');
      setEmail('');
      setPhone('');
      setPassword('');
      queryClient.invalidateQueries({ queryKey: ['branch', 'employees'] });
      pushToast({ variant: 'success', message: 'Branch employee added successfully.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const updateMutation = useMutation({
    mutationFn: async (params: {
      id: string;
      payload: { fullName?: string; phone?: string; status?: 'active' | 'suspended' };
    }) => {
      await apiClient.patch(ENDPOINTS.BRANCH.EMPLOYEE_DETAIL(params.id), params.payload);
      return params;
    },
    onSuccess: () => {
      setDialogMode('none');
      setEditTarget(null);
      setStatusConfirm(null);
      queryClient.invalidateQueries({ queryKey: ['branch', 'employees'] });
      pushToast({ variant: 'success', message: 'Branch employee updated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return employees.filter((e) => {
      if (activeTab !== 'all' && e.status !== activeTab) return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        e.fullName.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q) ||
        e.roles.some((r) => r.name.toLowerCase().includes(q))
      );
    });
  }, [employees, activeTab, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);
  const activeCount = employees.filter((e) => e.status === 'active').length;
  const suspendedCount = employees.filter((e) => e.status === 'suspended').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Branch Team &amp; Employees</h1>
          <p className="text-xs text-text-muted">
            Manage branch operators, dispatchers, and local support staff inside your branch scope.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFullName('');
            setEmail('');
            setPhone('');
            setPassword('');
            setDialogMode('create');
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
        >
          <AppIcon name="plus" className="h-4 w-4" />
          Add Branch Employee
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard
          title="Total Team Members"
          value={String(employees.length)}
          deltaText="Branch-scoped team"
          icon="users"
          variant="blue"
        />
        <KpiStatCard
          title="Active Operators"
          value={String(activeCount)}
          deltaText="Enabled portal access"
          icon="check"
          variant="green"
        />
        <KpiStatCard
          title="Suspended"
          value={String(suspendedCount)}
          deltaText="Revoked access"
          positive={suspendedCount === 0}
          icon="shieldAlert"
          variant="amber"
        />
      </div>

      <DataTableCard
        title="Branch Staff Roster"
        subtitle="Employees assigned to your operating branch"
        tabs={[
          { key: 'all', label: 'All Team', badgeCount: employees.length },
          { key: 'active', label: 'Active', badgeCount: activeCount },
          { key: 'suspended', label: 'Suspended', badgeCount: suspendedCount },
        ]}
        activeTab={activeTab}
        onTabChange={(k) => {
          setActiveTab(k);
          setPage(1);
        }}
        searchValue={searchQuery}
        onSearchChange={(v) => {
          setSearchQuery(v);
          setPage(1);
        }}
        searchPlaceholder="Search employee name, email, or role..."
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No branch employees found"
        emptyDescription="Add your first branch operator to delegate local booking and order fulfilment."
      >
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Branch Roles</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((emp) => (
              <tr key={emp.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{emp.fullName}</p>
                  <p className="text-[11px] text-text-muted">
                    {emp.email} {emp.phone ? `· ${emp.phone}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {emp.roles.length === 0 ? (
                      <span className="text-[11px] text-text-muted">Branch Staff</span>
                    ) : (
                      emp.roles.map((r) => (
                        <span
                          key={r.id}
                          className="rounded-md bg-elevated px-2 py-0.5 text-[10px] font-medium text-text-secondary"
                        >
                          {r.name}
                        </span>
                      ))
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-text-muted">
                  {emp.createdAtUtc ? new Date(emp.createdAtUtc).toLocaleDateString() : '—'}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={emp.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Profile',
                        icon: 'eye',
                        onClick: () => setInspectRow(emp),
                      },
                      {
                        label: 'Edit Details',
                        icon: 'sliders',
                        onClick: () => {
                          setEditTarget(emp);
                          setFullName(emp.fullName);
                          setPhone(emp.phone ?? '');
                          setDialogMode('edit');
                        },
                      },
                      {
                        label: emp.status === 'active' ? 'Suspend Employee' : 'Reactivate Employee',
                        icon: emp.status === 'active' ? 'xCircle' : 'check',
                        variant: emp.status === 'active' ? 'danger' : 'success',
                        onClick: () =>
                          setStatusConfirm({
                            employee: emp,
                            nextStatus: emp.status === 'active' ? 'suspended' : 'active',
                          }),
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
        open={dialogMode === 'create'}
        onClose={() => setDialogMode('none')}
        title="Add Branch Employee"
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Full Name</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rohan Mehta"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Work Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="operator@branch.tour360.com"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Phone (optional)</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98..."
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Initial Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Defaults to Tour360!Staff2026"
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDialogMode('none')}
              className="rounded-lg border border-border px-3 py-1.5 font-medium text-text-secondary hover:bg-elevated"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!fullName.trim() || !email.trim() || createMutation.isPending}
              onClick={() => createMutation.mutate()}
              className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {createMutation.isPending ? 'Saving...' : 'Create Employee'}
            </button>
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={dialogMode === 'edit' && Boolean(editTarget)}
        onClose={() => setDialogMode('none')}
        title={`Edit Employee · ${editTarget?.fullName ?? ''}`}
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Full Name</span>
            <input
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Phone</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setDialogMode('none')}
              className="rounded-lg border border-border px-3 py-1.5 font-medium text-text-secondary hover:bg-elevated"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={updateMutation.isPending}
              onClick={() => {
                if (!editTarget) return;
                updateMutation.mutate({
                  id: editTarget.id,
                  payload: { fullName: fullName.trim(), phone: phone.trim() || undefined },
                });
              }}
              className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              Save Changes
            </button>
          </div>
        </div>
      </ResponsiveDialog>

      <ConfirmDialog
        open={Boolean(statusConfirm)}
        onClose={() => setStatusConfirm(null)}
        onConfirm={() => {
          if (statusConfirm) {
            updateMutation.mutate({
              id: statusConfirm.employee.id,
              payload: { status: statusConfirm.nextStatus },
            });
          }
        }}
        title={`${statusConfirm?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Employee · ${statusConfirm?.employee.fullName ?? ''}`}
        description="Controls whether this employee can sign into the Branch Portal."
        confirmLabel={
          statusConfirm?.nextStatus === 'suspended' ? 'Suspend Employee' : 'Reactivate Employee'
        }
        variant={statusConfirm?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        isPending={updateMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={`Employee Details · ${inspectRow?.fullName ?? ''}`}
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={[
              { label: 'Full Name', value: inspectRow.fullName },
              { label: 'Email', value: inspectRow.email },
              { label: 'Phone', value: inspectRow.phone ?? '—' },
              {
                label: 'Roles',
                value: inspectRow.roles.map((r) => r.name).join(', ') || 'Branch Staff',
              },
              { label: 'Status', value: <StatusBadge status={inspectRow.status} /> },
            ]}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}
