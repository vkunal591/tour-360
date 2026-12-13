'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminRoleRecord, ENDPOINTS, SCOPE_LEVELS, ScopeLevel } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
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

interface StaffRow {
  id: string;
  email: string;
  phone?: string | null;
  fullName: string;
  orgScopeLevel: ScopeLevel;
  branchId?: string | null;
  countryId?: string | null;
  stateId?: string | null;
  cityId?: string | null;
  status: 'active' | 'suspended';
  createdAtUtc: string;
  branch?: { id: string; name: string; branchCode: string } | null;
  roles: Array<{ id: string; slug: string; name: string }>;
}

interface BranchOption {
  id: string;
  name: string;
  branchCode: string;
}

interface GeoNode {
  id: string;
  nodeType: 'country' | 'state' | 'city';
  name: string;
}

export default function AdminEmployeesPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [dialogMode, setDialogMode] = useState<'none' | 'create' | 'edit' | 'roles'>('none');
  const [inspectRow, setInspectRow] = useState<StaffRow | null>(null);
  const [editTarget, setEditTarget] = useState<StaffRow | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    staff: StaffRow;
    nextStatus: 'active' | 'suspended';
  } | null>(null);

  // Create / Edit Form State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [orgScopeLevel, setOrgScopeLevel] = useState<ScopeLevel>('global');
  const [branchId, setBranchId] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [cityId, setCityId] = useState('');
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  const { data: staffList = [], isLoading } = useQuery({
    queryKey: ['admin', 'staff'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<StaffRow[]>(ENDPOINTS.ADMIN.STAFF)).data,
  });

  const { data: roles = [] } = useQuery({
    queryKey: ['admin', 'roles'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<AdminRoleRecord[]>(ENDPOINTS.ADMIN.ROLES)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchOption[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  const { data: geoNodes = [] } = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.ADMIN.STAFF, {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password: password || undefined,
        orgScopeLevel,
        branchId: orgScopeLevel === 'branch' && branchId ? branchId : undefined,
        countryId: orgScopeLevel === 'country' && countryId ? countryId : undefined,
        stateId: orgScopeLevel === 'state' && stateId ? stateId : undefined,
        cityId: orgScopeLevel === 'city' && cityId ? cityId : undefined,
        roleIds: selectedRoleIds.length > 0 ? selectedRoleIds : undefined,
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      resetForm();
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
      pushToast({ variant: 'success', message: 'Staff member provisioned successfully.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const updateMutation = useMutation({
    mutationFn: async (params: {
      id: string;
      payload: {
        fullName?: string;
        phone?: string;
        status?: 'active' | 'suspended';
        orgScopeLevel?: ScopeLevel;
        branchId?: string | null;
      };
    }) => {
      await apiClient.patch(ENDPOINTS.ADMIN.STAFF_DETAIL(params.id), params.payload);
      return params;
    },
    onSuccess: () => {
      setDialogMode('none');
      setEditTarget(null);
      setStatusConfirm(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
      pushToast({ variant: 'success', message: 'Staff profile updated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const rolesMutation = useMutation({
    mutationFn: async () => {
      if (!editTarget) return;
      await apiClient.patch(ENDPOINTS.ADMIN.STAFF_ROLES(editTarget.id), {
        userId: editTarget.id,
        roleIds: selectedRoleIds,
        scopeLevel: orgScopeLevel,
        branchId: orgScopeLevel === 'branch' ? branchId || null : null,
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      setEditTarget(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'staff'] });
      pushToast({ variant: 'success', message: 'Staff roles & scope updated cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const resetForm = () => {
    setFullName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setOrgScopeLevel('global');
    setBranchId('');
    setCountryId('');
    setStateId('');
    setCityId('');
    setSelectedRoleIds([]);
  };

  const openCreate = () => {
    resetForm();
    setDialogMode('create');
  };

  const openEdit = (row: StaffRow) => {
    setEditTarget(row);
    setFullName(row.fullName);
    setPhone(row.phone ?? '');
    setOrgScopeLevel(row.orgScopeLevel);
    setBranchId(row.branchId ?? '');
    setDialogMode('edit');
  };

  const openRoles = (row: StaffRow) => {
    setEditTarget(row);
    setOrgScopeLevel(row.orgScopeLevel);
    setBranchId(row.branchId ?? '');
    setSelectedRoleIds(row.roles.map((r) => r.id));
    setDialogMode('roles');
  };

  const filtered = useMemo(() => {
    return staffList.filter((s) => {
      if (activeTab === 'global' && s.orgScopeLevel !== 'global') return false;
      if (
        activeTab === 'regional' &&
        !['country', 'state', 'city'].includes(s.orgScopeLevel)
      ) {
        return false;
      }
      if (activeTab === 'branch' && s.orgScopeLevel !== 'branch') return false;

      const iso = String(s.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;

      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.branch?.name ?? '').toLowerCase().includes(q) ||
        s.roles.some((r) => r.name.toLowerCase().includes(q))
      );
    });
  }, [staffList, activeTab, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  const globalCount = staffList.filter((s) => s.orgScopeLevel === 'global').length;
  const regionalCount = staffList.filter((s) =>
    ['country', 'state', 'city'].includes(s.orgScopeLevel),
  ).length;
  const branchStaffCount = staffList.filter((s) => s.orgScopeLevel === 'branch').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Employees &amp; Internal Staff</h1>
          <p className="text-xs text-text-muted">
            Onboard Head Office admins, regional managers, and branch employees with RBAC scope bindings.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
        >
          <AppIcon name="plus" className="h-4 w-4" />
          Add Staff / Employee
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard
          title="Total Employees"
          value={String(staffList.length)}
          deltaText="All internal staff"
          icon="users"
          variant="blue"
        />
        <KpiStatCard
          title="Head Office & Regional"
          value={String(globalCount + regionalCount)}
          deltaText={`${globalCount} global · ${regionalCount} regional`}
          icon="globe"
          variant="purple"
        />
        <KpiStatCard
          title="Branch-Scoped Employees"
          value={String(branchStaffCount)}
          deltaText="Assigned to branches"
          icon="building"
          variant="green"
        />
      </div>

      <DataTableCard
        title="Staff Roster"
        subtitle="Admin, regional, and branch staff accounts"
        tabs={[
          { key: 'all', label: 'All Staff', badgeCount: staffList.length },
          { key: 'global', label: 'Head Office', badgeCount: globalCount },
          { key: 'regional', label: 'Regional', badgeCount: regionalCount },
          { key: 'branch', label: 'Branch Staff', badgeCount: branchStaffCount },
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
        searchPlaceholder="Search staff name, email, role, or branch..."
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        isLoading={isLoading}
        emptyTitle="No staff members matched"
        emptyDescription="Create an employee or adjust your active scope filter."
      >
        <table className="w-full min-w-[740px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Scope &amp; Branch</th>
              <th className="px-4 py-3">Assigned Roles</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((s) => (
              <tr key={s.id} className="hover:bg-elevated/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{s.fullName}</p>
                  <p className="text-[11px] text-text-muted">
                    {s.email} {s.phone ? `· ${s.phone}` : ''}
                  </p>
                </td>
                <td className="px-4 py-3 text-text-secondary">
                  <span className="capitalize">{s.orgScopeLevel}</span>
                  {s.branch ? ` · ${s.branch.name} (${s.branch.branchCode})` : ''}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {s.roles.length === 0 ? (
                      <span className="text-[11px] text-text-muted">Unassigned</span>
                    ) : (
                      s.roles.map((r) => (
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
                <td className="px-4 py-3">
                  <StatusBadge status={s.status} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Inspect Profile',
                        icon: 'eye',
                        onClick: () => setInspectRow(s),
                      },
                      {
                        label: 'Edit Profile & Scope',
                        icon: 'sliders',
                        onClick: () => openEdit(s),
                      },
                      {
                        label: 'Manage Roles',
                        icon: 'shieldCheck',
                        onClick: () => openRoles(s),
                      },
                      {
                        label: s.status === 'active' ? 'Suspend Staff' : 'Reactivate Staff',
                        icon: s.status === 'active' ? 'xCircle' : 'check',
                        variant: s.status === 'active' ? 'danger' : 'success',
                        onClick: () =>
                          setStatusConfirm({
                            staff: s,
                            nextStatus: s.status === 'active' ? 'suspended' : 'active',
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

      {/* Create Staff Dialog */}
      <ResponsiveDialog
        open={dialogMode === 'create'}
        onClose={() => setDialogMode('none')}
        title="Add New Staff / Employee"
        size="md"
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Full Name</span>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ananya Verma"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@tour360.com"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Phone (optional)</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Initial Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Defaults to Tour360!Staff2026"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Org Scope Level</span>
              <select
                value={orgScopeLevel}
                onChange={(e) => setOrgScopeLevel(e.target.value as ScopeLevel)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              >
                {SCOPE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </label>

            {orgScopeLevel === 'branch' && (
              <label className="space-y-1">
                <span className="font-semibold text-text-secondary">Branch Assignment</span>
                <select
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
                >
                  <option value="">Select branch...</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.branchCode})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {['country', 'state', 'city'].includes(orgScopeLevel) && (
              <label className="space-y-1">
                <span className="font-semibold text-text-secondary">Geo Territory Node</span>
                <select
                  value={
                    orgScopeLevel === 'country'
                      ? countryId
                      : orgScopeLevel === 'state'
                        ? stateId
                        : cityId
                  }
                  onChange={(e) => {
                    if (orgScopeLevel === 'country') setCountryId(e.target.value);
                    else if (orgScopeLevel === 'state') setStateId(e.target.value);
                    else setCityId(e.target.value);
                  }}
                  className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
                >
                  <option value="">Select {orgScopeLevel}...</option>
                  {geoNodes
                    .filter((n) => n.nodeType === orgScopeLevel)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="font-semibold text-text-secondary">Initial RBAC Roles</span>
            <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto rounded-lg border border-border bg-canvas p-2.5 sm:grid-cols-2">
              {roles.map((r) => {
                const checked = selectedRoleIds.includes(r.id);
                return (
                  <label key={r.id} className="flex cursor-pointer items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedRoleIds((prev) =>
                          checked ? prev.filter((id) => id !== r.id) : [...prev, r.id],
                        )
                      }
                    />
                    <span className="text-text-primary">{r.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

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
              {createMutation.isPending ? 'Provisioning...' : 'Create Staff Account'}
            </button>
          </div>
        </div>
      </ResponsiveDialog>

      {/* Edit Staff Dialog */}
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
          <label className="block space-y-1">
            <span className="font-semibold text-text-secondary">Org Scope Level</span>
            <select
              value={orgScopeLevel}
              onChange={(e) => setOrgScopeLevel(e.target.value as ScopeLevel)}
              className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
            >
              {SCOPE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>
          {orgScopeLevel === 'branch' && (
            <label className="block space-y-1">
              <span className="font-semibold text-text-secondary">Operating Branch</span>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              >
                <option value="">Select branch...</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.branchCode})
                  </option>
                ))}
              </select>
            </label>
          )}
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
                  payload: {
                    fullName: fullName.trim(),
                    phone: phone.trim() || undefined,
                    orgScopeLevel,
                    branchId: orgScopeLevel === 'branch' ? branchId || null : null,
                  },
                });
              }}
              className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              Save Changes
            </button>
          </div>
        </div>
      </ResponsiveDialog>

      {/* Roles Dialog */}
      <ResponsiveDialog
        open={dialogMode === 'roles' && Boolean(editTarget)}
        onClose={() => setDialogMode('none')}
        title={`Assign Roles · ${editTarget?.fullName ?? ''}`}
        size="sm"
      >
        <div className="space-y-3 text-xs">
          <div className="max-h-56 space-y-1.5 overflow-y-auto rounded-lg border border-border bg-canvas p-3">
            {roles.map((r) => {
              const checked = selectedRoleIds.includes(r.id);
              return (
                <label key={r.id} className="flex cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedRoleIds((prev) =>
                        checked ? prev.filter((id) => id !== r.id) : [...prev, r.id],
                      )
                    }
                  />
                  <span className="font-medium text-text-primary">{r.name}</span>
                  <span className="text-[10px] text-text-muted">({r.scopeLevel})</span>
                </label>
              );
            })}
          </div>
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
              disabled={rolesMutation.isPending}
              onClick={() => rolesMutation.mutate()}
              className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              Update Roles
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
              id: statusConfirm.staff.id,
              payload: { status: statusConfirm.nextStatus },
            });
          }
        }}
        title={`${statusConfirm?.nextStatus === 'suspended' ? 'Suspend' : 'Reactivate'} Staff · ${statusConfirm?.staff.fullName ?? ''}`}
        description="Suspending immediately revokes dashboard & API access for this staff member."
        confirmLabel={
          statusConfirm?.nextStatus === 'suspended' ? 'Suspend Staff' : 'Reactivate Staff'
        }
        variant={statusConfirm?.nextStatus === 'suspended' ? 'danger' : 'primary'}
        isPending={updateMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title={`Staff Profile · ${inspectRow?.fullName ?? ''}`}
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={[
              { label: 'Full Name', value: inspectRow.fullName },
              { label: 'Email', value: inspectRow.email },
              { label: 'Phone', value: inspectRow.phone ?? '—' },
              { label: 'Scope Level', value: inspectRow.orgScopeLevel },
              {
                label: 'Branch',
                value: inspectRow.branch
                  ? `${inspectRow.branch.name} (${inspectRow.branch.branchCode})`
                  : 'Head Office / Regional',
              },
              {
                label: 'Roles',
                value: inspectRow.roles.map((r) => r.name).join(', ') || 'None',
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
