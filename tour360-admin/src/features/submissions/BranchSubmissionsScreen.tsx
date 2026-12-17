'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS, QUERY_KEYS, TOAST_KEYS, TourPackageSubmissionValues } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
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
import { BranchDestinationDialog, BranchProductDialog } from './helpers/BranchDestProductDialogs';
import { BranchPackageDialog } from './helpers/BranchPackageDialog';
import { useBranchSubmissionsQueries } from './submissions.api';
import { EMPTY_BRANCH_DEST_FORM, EMPTY_BRANCH_PRODUCT_FORM, UnifiedSubmission } from './submissions.model';

const BRANCH_SUB_COLUMNS: DataTableColumn<UnifiedSubmission>[] = [
  { key: 'entity', header: 'Entity', className: 'uppercase font-semibold text-primary', render: (s) => s.entityType },
  { key: 'title', header: 'Title', className: 'font-semibold text-text-primary', render: (s) => s.title },
  { key: 'details', header: 'Details', className: 'text-text-secondary', render: (s) => s.meta },
  { key: 'status', header: 'Approval Status', render: (s) => <StatusBadge status={s.approvalStatus} /> },
];

export function BranchSubmissionsScreen() {
  const { t, formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all' });

  useEffect(() => { setActiveTab(searchParams.get('tab') ?? 'all'); }, [searchParams, setActiveTab]);

  const [dialogMode, setDialogMode] = useState<'none' | 'package' | 'destination' | 'product'>('none');
  const [inspectItem, setInspectItem] = useState<UnifiedSubmission | null>(null);
  const [destForm, setDestForm] = useState(EMPTY_BRANCH_DEST_FORM);
  const [prodForm, setProdForm] = useState(EMPTY_BRANCH_PRODUCT_FORM);

  const { data, isLoading, error, refetch, destinations, geoNodes } = useBranchSubmissionsQueries(accessToken);

  const submissions: UnifiedSubmission[] = useMemo(() => {
    if (!data) return [];
    return [
      ...(data.destinations ?? []).map((d) => ({ id: d.id, entityType: 'destination' as const, title: d.name, meta: d.timezone, approvalStatus: d.approvalStatus })),
      ...(data.packages ?? []).map((p) => ({ id: p.id, entityType: 'package' as const, title: p.title, meta: `${p.experienceType.toUpperCase()} · ${formatPrice(p.basePriceMinor, p.baseCurrency ?? 'INR')}`, approvalStatus: p.approvalStatus })),
      ...(data.products ?? []).map((pr) => ({ id: pr.id, entityType: 'product' as const, title: pr.title, meta: `${pr.sku} · ${formatPrice(pr.basePriceMinor, pr.baseCurrency ?? 'USD')}`, approvalStatus: pr.approvalStatus })),
    ];
  }, [data, formatPrice]);

  const submitPkgMutation = useToastMutation({
    mutationFn: (vars: { values: TourPackageSubmissionValues; resetForm: () => void }) => apiClient.post(ENDPOINTS.BRANCH.TOUR_PACKAGES(vars.values.destinationId), vars.values),
    invalidateKeys: [QUERY_KEYS.branchSubmissions()],
    successMessage: () => t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING),
    onSuccess: (_, vars) => { setDialogMode('none'); vars.resetForm(); },
  });

  const submitDestMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.BRANCH.DESTINATIONS, { name: destForm.name.trim(), countryId: destForm.countryId, stateId: destForm.stateId, cityId: destForm.cityId, timezone: 'Asia/Kolkata', categories: ['heritage', '360'], summary: destForm.summary.trim(), filmingPermissionConfirmed: destForm.filmingConsent }),
    invalidateKeys: [QUERY_KEYS.branchSubmissions()],
    successMessage: () => t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING),
    onSuccess: () => { setDialogMode('none'); setDestForm(EMPTY_BRANCH_DEST_FORM); },
  });

  const submitProductMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.BRANCH.PRODUCTS, { destinationId: prodForm.destinationId || destinations[0]?.id, sku: prodForm.sku.trim().toUpperCase(), title: prodForm.title.trim(), category: 'handicraft', description: prodForm.description.trim(), basePriceMinor: prodForm.priceMinor, baseCurrency: prodForm.currency, weightGrams: prodForm.weightGrams }),
    invalidateKeys: [QUERY_KEYS.branchSubmissions()],
    successMessage: () => t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING),
    onSuccess: () => { setDialogMode('none'); setProdForm(EMPTY_BRANCH_PRODUCT_FORM); },
  });

  const filtered = useFilteredRows({
    rows: submissions,
    searchQuery,
    getSearchValues: (s) => [s.title, s.meta],
    predicate: (s) => {
      if (activeTab === 'pending_approval' && s.approvalStatus !== 'pending_approval') return false;
      if ((activeTab === 'destination' || activeTab === 'package' || activeTab === 'product') && s.entityType !== activeTab) return false;
      return true;
    },
  }, [activeTab]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">Company-Owned Branch Content Submissions</h1>
          <p className="text-xs text-text-muted">All branch-created destinations, tour packages, and products enter `pending_approval` until approved by Head Office.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AppButton variant="secondary" onClick={() => setDialogMode('destination')}>+ Destination</AppButton>
          <AppButton variant="secondary" onClick={() => setDialogMode('product')}>+ Product</AppButton>
          <AppButton icon="plus" onClick={() => setDialogMode('package')}>Submit Tour Package</AppButton>
        </div>
      </div>

      <DataTableCard
        title="Branch Submission History"
        tabs={[{ key: 'all', label: 'All Items' }, { key: 'pending_approval', label: 'Pending Approval' }, { key: 'destination', label: 'Destinations' }, { key: 'package', label: 'Packages' }, { key: 'product', label: 'Products' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search submitted title or metadata..." searchValue={searchQuery} onSearchChange={setSearchQuery}
        onReset={() => { setActiveTab('all'); resetFilters(); }} isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} totalItems={filtered.length} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        <DataTable
          rows={filtered}
          columns={BRANCH_SUB_COLUMNS}
          rowKey={(s) => `${s.entityType}-${s.id}`}
          page={page}
          pageSize={pageSize}
          minWidthClass="min-w-[600px]"
          rowActions={(s) => [{ label: 'Inspect Details', icon: 'eye', onClick: () => setInspectItem(s) }]}
        />
      </DataTableCard>

      <BranchPackageDialog open={dialogMode === 'package'} destinations={destinations} isPending={submitPkgMutation.isPending} onClose={() => setDialogMode('none')} onSubmitValues={(values, resetForm) => submitPkgMutation.mutate({ values, resetForm })} />
      <BranchDestinationDialog open={dialogMode === 'destination'} form={destForm} geoNodes={geoNodes} isPending={submitDestMutation.isPending} onClose={() => setDialogMode('none')} onChange={setDestForm} onSubmit={() => submitDestMutation.mutate()} />
      <BranchProductDialog open={dialogMode === 'product'} form={prodForm} destinations={destinations} isPending={submitProductMutation.isPending} onClose={() => setDialogMode('none')} onChange={setProdForm} onSubmit={() => submitProductMutation.mutate()} />

      <InspectRecordDialog
        item={inspectItem}
        onClose={() => setInspectItem(null)}
        title={(item) => item.title}
        fields={(item) => [
          { label: 'ID', value: item.id, mono: true },
          { label: 'Type', value: item.entityType.toUpperCase() },
          { label: 'Summary', value: item.meta },
          { label: 'Approval Status', value: <StatusBadge status={item.approvalStatus} /> },
        ]}
      />
    </div>
  );
}
