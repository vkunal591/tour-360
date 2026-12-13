'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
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

interface GeoNode {
  id: string;
  nodeType: 'country' | 'state' | 'city';
  name: string;
  isoCode?: string | null;
  parentId?: string | null;
  defaultTimezone: string;
  defaultCurrency: string;
}

interface BranchRow {
  id: string;
  branchCode: string;
  name: string;
  ownershipType: 'company_owned' | 'franchise';
  countryId: string;
  stateId: string;
  cityId: string;
  address: string;
  timezone: string;
  status: string;
  createdAtUtc?: string;
}

interface FranchiseRow {
  id: string;
  branchId: string;
  legalEntityName: string;
  franchiseFeeMinor: number;
  securityDepositMinor: number;
  currency: string;
  platformShareBps: number;
  franchiseShareBps: number;
  complianceScore: number;
  renewalStatus: string;
  branch?: { id: string; name: string; branchCode: string; status: string };
}

function AdminBranchesContent() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [dialogMode, setDialogMode] = useState<'none' | 'branch' | 'geo' | 'franchise'>('none');
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [confirmApproveBranch, setConfirmApproveBranch] = useState<BranchRow | null>(null);

  // Branch Create State
  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [ownershipType, setOwnershipType] = useState<'company_owned' | 'franchise'>('company_owned');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [cityId, setCityId] = useState('');
  const [address, setAddress] = useState('');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  // Geo Create State
  const [geoType, setGeoType] = useState<'country' | 'state' | 'city'>('city');
  const [geoName, setGeoName] = useState('');
  const [geoIso, setGeoIso] = useState('IN');
  const [geoParentId, setGeoParentId] = useState('');
  const [geoTz, setGeoTz] = useState('Asia/Kolkata');

  // Franchise Agreement State
  const [frBranchId, setFrBranchId] = useState('');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [platformShareBps, setPlatformShareBps] = useState(2000);
  const [franchiseFeeMinor, setFranchiseFeeMinor] = useState(500000);

  const { data: branches = [], isLoading } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchRow[]>(ENDPOINTS.ADMIN.BRANCHES)).data,
  });

  const { data: geoNodes = [] } = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const { data: franchises = [], isLoading: loadingFranchises } = useQuery({
    queryKey: ['admin', 'franchises'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<FranchiseRow[]>(ENDPOINTS.ADMIN.FRANCHISES)).data,
  });

  const countries = useMemo(() => geoNodes.filter((n) => n.nodeType === 'country'), [geoNodes]);
  const states = useMemo(
    () => geoNodes.filter((n) => n.nodeType === 'state' && (!countryId || n.parentId === countryId)),
    [geoNodes, countryId],
  );
  const cities = useMemo(
    () => geoNodes.filter((n) => n.nodeType === 'city' && (!stateId || n.parentId === stateId)),
    [geoNodes, stateId],
  );

  const approveMutation = useMutation({
    mutationFn: async (branchId: string) => {
      await apiClient.post(ENDPOINTS.ADMIN.BRANCH_APPROVE(branchId), {});
    },
    onSuccess: () => {
      setConfirmApproveBranch(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'branches'] });
      pushToast({ variant: 'success', message: 'Operating branch approved cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const approveFranchiseMutation = useMutation({
    mutationFn: async (franchiseId: string) => {
      await apiClient.post(ENDPOINTS.ADMIN.FRANCHISE_APPROVE(franchiseId), {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'franchises'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'branches'] });
      pushToast({ variant: 'success', message: 'Franchise agreement activated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const createBranchMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<BranchRow>(ENDPOINTS.ADMIN.BRANCHES, {
        branchCode: branchCode.trim().toUpperCase(),
        name: branchName.trim(),
        ownershipType,
        countryId,
        stateId,
        cityId,
        address: address.trim(),
        timezone: timezone.trim(),
      });
      return res.data;
    },
    onSuccess: (created) => {
      setDialogMode('none');
      setBranchCode('');
      setBranchName('');
      setAddress('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'branches'] });
      pushToast({ variant: 'success', message: `Operating unit ${created.branchCode} created.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const createGeoMutation = useMutation({
    mutationFn: async () => {
      if (geoType === 'country') {
        await apiClient.post(ENDPOINTS.ADMIN.GEO_COUNTRIES, {
          name: geoName.trim(),
          isoCode: geoIso.trim().toUpperCase(),
          defaultTimezone: geoTz.trim(),
        });
      } else if (geoType === 'state') {
        await apiClient.post(ENDPOINTS.ADMIN.GEO_STATES, {
          name: geoName.trim(),
          parentId: geoParentId,
        });
      } else {
        await apiClient.post(ENDPOINTS.ADMIN.GEO_CITIES, {
          name: geoName.trim(),
          parentId: geoParentId,
          defaultTimezone: geoTz.trim(),
        });
      }
    },
    onSuccess: () => {
      setDialogMode('none');
      setGeoName('');
      queryClient.invalidateQueries({ queryKey: ['geo', 'hierarchy'] });
      pushToast({ variant: 'success', message: 'Geography hierarchy node created.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const createFranchiseMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.ADMIN.FRANCHISES, {
        branchId: frBranchId,
        legalEntityName: legalEntityName.trim(),
        platformShareBps,
        franchiseShareBps: 10000 - platformShareBps,
        franchiseFeeMinor,
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      setLegalEntityName('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'franchises'] });
      pushToast({ variant: 'success', message: 'Franchise agreement recorded.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filteredBranches = useMemo(() => {
    return branches.filter((b) => {
      if (activeTab === 'company_owned' && b.ownershipType !== 'company_owned') return false;
      if (activeTab === 'franchise_units' && b.ownershipType !== 'franchise') return false;
      if (activeTab === 'pending' && b.status !== 'pending') return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      const iso = String(b.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q && !b.name.toLowerCase().includes(q) && !b.branchCode.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [branches, activeTab, statusFilter, dateRange, searchQuery]);

  const filteredFranchises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return franchises.filter(
      (f) =>
        !q ||
        f.legalEntityName.toLowerCase().includes(q) ||
        (f.branch?.name ?? '').toLowerCase().includes(q) ||
        (f.branch?.branchCode ?? '').toLowerCase().includes(q),
    );
  }, [franchises, searchQuery]);

  const filteredGeo = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return geoNodes.filter(
      (g) => !q || g.name.toLowerCase().includes(q) || g.nodeType.toLowerCase().includes(q),
    );
  }, [geoNodes, searchQuery]);

  const totalItems =
    activeTab === 'agreements'
      ? filteredFranchises.length
      : activeTab === 'geo'
        ? filteredGeo.length
        : filteredBranches.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Branches, Geo Hierarchy &amp; Franchises
          </h1>
          <p className="text-xs text-text-muted">
            Manage geographical nodes, Company-Owned Branch approvals, and Franchise commercial agreements.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialogMode('geo')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            + Geo Node
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('franchise')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            + Franchise Agreement
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('branch')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>Add Operating Branch</span>
          </button>
        </div>
      </div>

      <DataTableCard
        title="Network Directory"
        tabs={[
          { key: 'all', label: 'All Units' },
          { key: 'company_owned', label: 'Company-Owned' },
          { key: 'franchise_units', label: 'Franchises' },
          { key: 'pending', label: 'Pending' },
          { key: 'agreements', label: 'Franchise Agreements' },
          { key: 'geo', label: 'Geo Nodes' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search unit code, name, legal entity, or city..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={activeTab === 'geo' ? undefined : dateRange}
        onDateRangeChange={activeTab === 'geo' ? undefined : setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setStatusFilter('all');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading || loadingFranchises}
        totalItems={totalItems}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        filters={
          activeTab !== 'agreements' && activeTab !== 'geo' ? (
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
              <option value="approved">Approved</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </select>
          ) : undefined
        }
      >
        {activeTab === 'agreements' ? (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Legal Entity</th>
                <th className="px-4 py-3">Linked Branch</th>
                <th className="px-4 py-3">Split (Platform / Partner)</th>
                <th className="px-4 py-3">Fee / SLA</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredFranchises, page, pageSize).map((f) => (
                <tr key={f.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-semibold text-text-primary">{f.legalEntityName}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {f.branch?.name ?? f.branchId} ({f.branch?.branchCode ?? '—'})
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-secondary">
                    {f.platformShareBps / 100}% / {f.franchiseShareBps / 100}%
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {formatPrice(f.franchiseFeeMinor, f.currency as any)} · {f.complianceScore}/100
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={f.renewalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Agreement', icon: 'eye', onClick: () => setInspectRow(f as unknown as Record<string, unknown>) },
                        {
                          label: 'Approve & Activate',
                          icon: 'check',
                          variant: 'success',
                          hidden: f.branch?.status === 'approved',
                          onClick: () => approveFranchiseMutation.mutate(f.id),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : activeTab === 'geo' ? (
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">ISO</th>
                <th className="px-4 py-3">Default Timezone</th>
                <th className="px-4 py-3">Currency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredGeo, page, pageSize).map((g) => (
                <tr key={g.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 uppercase font-semibold text-primary">{g.nodeType}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{g.name}</td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{g.isoCode ?? '—'}</td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{g.defaultTimezone}</td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{g.defaultCurrency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Branch Code</th>
                <th className="px-4 py-3">Unit Name &amp; Address</th>
                <th className="px-4 py-3">Ownership</th>
                <th className="px-4 py-3">Timezone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredBranches, page, pageSize).map((b) => (
                <tr key={b.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-semibold text-text-secondary">
                    {b.branchCode}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{b.name}</p>
                    <p className="text-[11px] text-text-muted">{b.address}</p>
                  </td>
                  <td className="px-4 py-3 capitalize text-text-secondary">
                    {b.ownershipType.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{b.timezone}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Unit', icon: 'eye', onClick: () => setInspectRow(b as unknown as Record<string, unknown>) },
                        {
                          label: 'Approve Branch',
                          icon: 'check',
                          variant: 'success',
                          hidden: b.status === 'approved',
                          onClick: () => setConfirmApproveBranch(b),
                        },
                        {
                          label: 'View SLA Scorecard',
                          icon: 'award',
                          onClick: () => router.push('/admin/quality'),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </DataTableCard>

      {/* Register Operating Branch */}
      <ResponsiveDialog
        open={dialogMode === 'branch'}
        onClose={() => setDialogMode('none')}
        title="Register Operating Branch or Franchise"
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDialogMode('none')}
              className="rounded-lg border border-border px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                !branchCode.trim() ||
                !branchName.trim() ||
                !countryId ||
                !stateId ||
                !cityId ||
                !address.trim() ||
                createBranchMutation.isPending
              }
              onClick={() => createBranchMutation.mutate()}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
            >
              {createBranchMutation.isPending ? 'Creating...' : 'Create Unit'}
            </button>
          </>
        }
      >
        <div className="grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <label className="font-semibold text-text-secondary">Branch Code</label>
            <input
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              placeholder="e.g. IN-DEL-01"
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Ownership Type</label>
            <select
              value={ownershipType}
              onChange={(e) => setOwnershipType(e.target.value as any)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="company_owned">Company-Owned Branch</option>
              <option value="franchise">Franchise Partner</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Country</label>
            <select
              value={countryId}
              onChange={(e) => {
                setCountryId(e.target.value);
                setStateId('');
                setCityId('');
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select Country...</option>
              {countries.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.isoCode})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">State / Region</label>
            <select
              value={stateId}
              onChange={(e) => {
                setStateId(e.target.value);
                setCityId('');
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select State...</option>
              {states.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">City</label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select City...</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">IANA Timezone</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Unit Name</label>
            <input
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder="Delhi Heritage Branch"
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Street Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Full local office address..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      {/* Geo Node Dialog */}
      <ResponsiveDialog
        open={dialogMode === 'geo'}
        onClose={() => setDialogMode('none')}
        title="Add Geography Hierarchy Node"
        size="sm"
        footer={
          <button
            type="button"
            disabled={!geoName.trim() || (geoType !== 'country' && !geoParentId) || createGeoMutation.isPending}
            onClick={() => createGeoMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Create Node
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Level</label>
            <select
              value={geoType}
              onChange={(e) => {
                setGeoType(e.target.value as any);
                setGeoParentId('');
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="country">Country</option>
              <option value="state">State / Province</option>
              <option value="city">City</option>
            </select>
          </div>
          {geoType !== 'country' && (
            <div>
              <label className="font-semibold text-text-secondary">
                Parent {geoType === 'state' ? 'Country' : 'State'}
              </label>
              <select
                value={geoParentId}
                onChange={(e) => setGeoParentId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="">Select Parent...</option>
                {geoNodes
                  .filter((n) => n.nodeType === (geoType === 'state' ? 'country' : 'state'))
                  .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
              </select>
            </div>
          )}
          <div>
            <label className="font-semibold text-text-secondary">Node Name</label>
            <input
              value={geoName}
              onChange={(e) => setGeoName(e.target.value)}
              placeholder="e.g. Rajasthan or Jaipur"
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          {geoType === 'country' && (
            <div>
              <label className="font-semibold text-text-secondary">ISO Code</label>
              <input
                value={geoIso}
                onChange={(e) => setGeoIso(e.target.value)}
                maxLength={3}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
              />
            </div>
          )}
          <div>
            <label className="font-semibold text-text-secondary">Timezone</label>
            <input
              value={geoTz}
              onChange={(e) => setGeoTz(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      {/* Franchise Agreement Dialog */}
      <ResponsiveDialog
        open={dialogMode === 'franchise'}
        onClose={() => setDialogMode('none')}
        title="Create Franchise Commercial Agreement"
        size="md"
        footer={
          <button
            type="button"
            disabled={!frBranchId || !legalEntityName.trim() || createFranchiseMutation.isPending}
            onClick={() => createFranchiseMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Save Agreement
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Franchise Branch</label>
            <select
              value={frBranchId}
              onChange={(e) => setFrBranchId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select Franchise Unit...</option>
              {branches
                .filter((b) => b.ownershipType === 'franchise')
                .map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.branchCode})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Legal Entity Name</label>
            <input
              value={legalEntityName}
              onChange={(e) => setLegalEntityName(e.target.value)}
              placeholder="Kyoto Cultural Tours K.K."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-text-secondary">Platform Share (BPS)</label>
              <input
                type="number"
                value={platformShareBps}
                onChange={(e) => setPlatformShareBps(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Onboarding Fee (Minor)</label>
              <input
                type="number"
                value={franchiseFeeMinor}
                onChange={(e) => setFranchiseFeeMinor(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </div>
      </ResponsiveDialog>

      <ConfirmDialog
        open={Boolean(confirmApproveBranch)}
        onClose={() => setConfirmApproveBranch(null)}
        onConfirm={() => confirmApproveBranch && approveMutation.mutate(confirmApproveBranch.id)}
        title={`Approve Branch · ${confirmApproveBranch?.branchCode ?? ''}`}
        description={`Mark "${confirmApproveBranch?.name ?? ''}" as an approved operating branch?`}
        confirmLabel="Approve Branch"
        isPending={approveMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title="Network Record Detail"
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={Object.entries(inspectRow as Record<string, unknown>)
              .slice(0, 8)
              .map(([k, v]) => ({
                label: k,
                value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—'),
              }))}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminBranchesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminBranchesContent />
    </Suspense>
  );
}
