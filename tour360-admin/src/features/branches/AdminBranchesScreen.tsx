'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { postCreateBranch, postCreateFranchise, postCreateGeoNode, useBranchesQueries } from './branches.api';
import { BranchRow, EMPTY_BRANCH_FORM, EMPTY_FRANCHISE_FORM, EMPTY_GEO_FORM } from './branches.model';
import { BranchCreateDialog } from './helpers/BranchCreateDialog';
import { BranchesTable, FranchiseAgreementsTable, GeoNodesTable } from './helpers/BranchesTabTables';
import { FranchiseCreateDialog, GeoCreateDialog } from './helpers/GeoFranchiseDialogs';

export function AdminBranchesScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all' });

  useEffect(() => { setActiveTab(searchParams.get('tab') ?? 'all'); }, [searchParams, setActiveTab]);

  const [dialogMode, setDialogMode] = useState<'none' | 'branch' | 'geo' | 'franchise'>('none');
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [confirmApproveBranch, setConfirmApproveBranch] = useState<BranchRow | null>(null);
  const [branchForm, setBranchForm] = useState(EMPTY_BRANCH_FORM);
  const [geoForm, setGeoForm] = useState(EMPTY_GEO_FORM);
  const [franchiseForm, setFranchiseForm] = useState(EMPTY_FRANCHISE_FORM);

  const { branches, geoNodes, franchises, isLoading, error, refetch } = useBranchesQueries(accessToken);

  const approveBranchMutation = useToastMutation({
    mutationFn: (branchId: string) => apiClient.post(ENDPOINTS.ADMIN.BRANCH_APPROVE(branchId), {}),
    invalidateKeys: [['admin', 'branches']],
    successMessage: 'Operating branch approved cleanly.',
    onSuccess: () => setConfirmApproveBranch(null),
  });
  const approveFranchiseMutation = useToastMutation({
    mutationFn: (franchiseId: string) => apiClient.post(ENDPOINTS.ADMIN.FRANCHISE_APPROVE(franchiseId), {}),
    invalidateKeys: [['admin', 'franchises'], ['admin', 'branches']],
    successMessage: 'Franchise agreement activated.',
  });
  const createBranchMutation = useToastMutation({
    mutationFn: () => postCreateBranch(branchForm),
    invalidateKeys: [['admin', 'branches']],
    successMessage: (created) => `Operating unit ${created.branchCode} created.`,
    onSuccess: () => { setDialogMode('none'); setBranchForm(EMPTY_BRANCH_FORM); },
  });
  const createGeoMutation = useToastMutation({
    mutationFn: () => postCreateGeoNode(geoForm),
    invalidateKeys: [['geo', 'hierarchy']],
    successMessage: 'Geography hierarchy node created.',
    onSuccess: () => { setDialogMode('none'); setGeoForm(EMPTY_GEO_FORM); },
  });
  const createFranchiseMutation = useToastMutation({
    mutationFn: () => postCreateFranchise(franchiseForm),
    invalidateKeys: [['admin', 'franchises']],
    successMessage: 'Franchise agreement recorded.',
    onSuccess: () => { setDialogMode('none'); setFranchiseForm(EMPTY_FRANCHISE_FORM); },
  });

  const filteredBranches = useFilteredRows({
    rows: branches,
    searchQuery,
    dateRange,
    getDate: (b) => b.createdAtUtc,
    getSearchValues: (b) => [b.name, b.branchCode],
    predicate: (b) => {
      if (activeTab === 'company_owned' && b.ownershipType !== 'company_owned') return false;
      if (activeTab === 'franchise_units' && b.ownershipType !== 'franchise') return false;
      if (activeTab === 'pending' && b.status !== 'pending') return false;
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      return true;
    },
  }, [activeTab, statusFilter]);

  const filteredFranchises = useFilteredRows({
    rows: franchises,
    searchQuery,
    getSearchValues: (f) => [f.legalEntityName, f.branch?.name, f.branch?.branchCode],
  });

  const filteredGeo = useFilteredRows({
    rows: geoNodes,
    searchQuery,
    getSearchValues: (g) => [g.name, g.nodeType],
  });

  const totalItems = activeTab === 'agreements' ? filteredFranchises.length : activeTab === 'geo' ? filteredGeo.length : filteredBranches.length;
  const showStatusFilter = activeTab !== 'agreements' && activeTab !== 'geo';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Territory & Franchises"
        title="Branches, Geo Hierarchy & Franchises"
        subtitle="Manage geographical nodes, Company-Owned Branch approvals, and Franchise commercial agreements."
        actions={
          <>
            <AppButton variant="secondary" onClick={() => setDialogMode('geo')}>+ Geo Node</AppButton>
            <AppButton variant="secondary" onClick={() => setDialogMode('franchise')}>+ Franchise Agreement</AppButton>
            <AppButton icon="plus" onClick={() => setDialogMode('branch')}>Add Operating Branch</AppButton>
          </>
        }
      />

      <DataTableCard
        title="Network Directory"
        tabs={[{ key: 'all', label: 'All Units' }, { key: 'company_owned', label: 'Company-Owned' }, { key: 'franchise_units', label: 'Franchises' }, { key: 'pending', label: 'Pending' }, { key: 'agreements', label: 'Franchise Agreements' }, { key: 'geo', label: 'Geo Nodes' }]}
        activeTab={activeTab} onTabChange={setActiveTab}
        searchPlaceholder="Search unit code, name, legal entity, or city..." searchValue={searchQuery} onSearchChange={setSearchQuery}
        dateRange={activeTab === 'geo' ? undefined : dateRange} onDateRangeChange={activeTab === 'geo' ? undefined : setDateRange}
        onReset={() => { setActiveTab('all'); resetFilters(); }}
        isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} totalItems={totalItems} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
        filterConfigs={showStatusFilter ? [{ key: 'status', ariaLabel: 'Status filter', value: statusFilter, onChange: setStatusFilter, options: [{ value: 'all', label: 'All Statuses' }, { value: 'approved', label: 'Approved' }, { value: 'pending', label: 'Pending' }, { value: 'suspended', label: 'Suspended' }] }] : undefined}
      >
        {activeTab === 'agreements' ? (
          <FranchiseAgreementsTable rows={filteredFranchises} page={page} pageSize={pageSize} onInspect={(f) => setInspectRow(f as unknown as Record<string, unknown>)} onApprove={(id) => approveFranchiseMutation.mutate(id)} />
        ) : activeTab === 'geo' ? (
          <GeoNodesTable rows={filteredGeo} page={page} pageSize={pageSize} />
        ) : (
          <BranchesTable rows={filteredBranches} page={page} pageSize={pageSize} onInspect={(b) => setInspectRow(b as unknown as Record<string, unknown>)} onApprove={setConfirmApproveBranch} onViewSla={() => router.push('/admin/quality')} />
        )}
      </DataTableCard>

      <BranchCreateDialog open={dialogMode === 'branch'} form={branchForm} geoNodes={geoNodes} isPending={createBranchMutation.isPending} onClose={() => setDialogMode('none')} onChange={setBranchForm} onSubmit={() => createBranchMutation.mutate()} />
      <GeoCreateDialog open={dialogMode === 'geo'} form={geoForm} geoNodes={geoNodes} isPending={createGeoMutation.isPending} onClose={() => setDialogMode('none')} onChange={setGeoForm} onSubmit={() => createGeoMutation.mutate()} />
      <FranchiseCreateDialog open={dialogMode === 'franchise'} form={franchiseForm} branches={branches} isPending={createFranchiseMutation.isPending} onClose={() => setDialogMode('none')} onChange={setFranchiseForm} onSubmit={() => createFranchiseMutation.mutate()} />

      <ConfirmDialog open={Boolean(confirmApproveBranch)} onClose={() => setConfirmApproveBranch(null)} onConfirm={() => confirmApproveBranch && approveBranchMutation.mutate(confirmApproveBranch.id)} title={`Approve Branch · ${confirmApproveBranch?.branchCode ?? ''}`} description={`Mark "${confirmApproveBranch?.name ?? ''}" as an approved operating branch?`} confirmLabel="Approve Branch" isPending={approveBranchMutation.isPending} />

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        title={() => 'Network Record Detail'}
        fields={(rec) => Object.entries(rec).slice(0, 8).map(([k, v]) => ({ label: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—') }))}
      />
    </div>
  );
}
