'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DynamicFieldConfig, DynamicFormDialog } from '@/components/forms/DynamicFormDialog';
import { AppButton } from '@/components/ui/AppButton';
import { DataTable, DataTableColumn } from '@/components/ui/DataTable';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { PageHeader } from '@/components/ui/PageHeader';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useAdminCmsQueries } from './cms.api';
import {
  BannerFormState,
  BannerRow,
  CouponFormState,
  CouponRow,
  EMPTY_BANNER_FORM,
  EMPTY_COUPON_FORM,
} from './cms.model';

const BANNER_COLUMNS: DataTableColumn<BannerRow>[] = [
  { key: 'placement', header: 'Placement', className: 'uppercase font-semibold text-primary', render: (b) => b.placement },
  {
    key: 'headline',
    header: 'Banner Headline',
    render: (b) => (
      <>
        <p className="font-semibold text-text-primary">{b.title}</p>
        <p className="text-[11px] text-text-muted">{b.subtitle}</p>
      </>
    ),
  },
  { key: 'route', header: 'Target Route', className: 'font-mono text-text-secondary', render: (b) => b.ctaUrl ?? '/' },
  { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.isActive ? 'active' : 'suspended'} /> },
];

const COUPON_COLUMNS: DataTableColumn<CouponRow>[] = [
  { key: 'code', header: 'Coupon Code', className: 'font-mono font-bold text-text-primary', render: (c) => c.code },
  {
    key: 'discount',
    header: 'Discount',
    className: 'text-text-secondary',
    render: (c) => (c.discountType === 'percent' ? `${c.discountValue}% discount` : `${c.currency} ${(c.discountValue / 100).toFixed(2)}`),
  },
  { key: 'redemptions', header: 'Redemptions', className: 'tabular-nums text-text-muted', render: (c) => `${c.usedCount} / ${c.maxUses}` },
  { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.isActive ? 'active' : 'suspended'} /> },
];

const BANNER_FIELDS: DynamicFieldConfig<BannerFormState>[] = [
  { key: 'title', label: 'Headline', type: 'text', colSpan: 2 },
  { key: 'subtitle', label: 'Subtitle', type: 'text', colSpan: 2 },
];

const COUPON_FIELDS: DynamicFieldConfig<CouponFormState>[] = [
  { key: 'code', label: 'Coupon Code', type: 'text', className: 'font-mono', colSpan: 2 },
  { key: 'discountValue', label: 'Percentage Discount (%)', type: 'number', min: 1, max: 90, colSpan: 2 },
];

export function AdminCmsScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, page, setPage, pageSize, setPageSize, resetFilters } =
    useTableQueryState({ initialTab: searchParams.get('tab') ?? 'banners' });

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'banners');
    setPage(1);
  }, [searchParams, setActiveTab, setPage]);

  const [dialogMode, setDialogMode] = useState<'none' | 'banner' | 'coupon'>('none');
  const [bannerForm, setBannerForm] = useState(EMPTY_BANNER_FORM);
  const [couponForm, setCouponForm] = useState(EMPTY_COUPON_FORM);

  const { banners, loadingBanners, bannersError, refetchBanners, coupons, loadingCoupons, couponsError, refetchCoupons } =
    useAdminCmsQueries(accessToken);

  const bannerMutation = useToastMutation({
    mutationFn: async () => (await apiClient.post<BannerRow>(ENDPOINTS.ADMIN.BANNERS, {
      placement: 'hero', title: bannerForm.title.trim(), subtitle: bannerForm.subtitle.trim() || undefined, ctaUrl: '/tours',
    })).data,
    invalidateKeys: [['admin', 'banners']],
    successMessage: 'CMS banner published cleanly.',
    onSuccess: () => { setDialogMode('none'); setBannerForm(EMPTY_BANNER_FORM); },
  });

  const toggleBannerMutation = useToastMutation({
    mutationFn: (input: { id: string; isActive: boolean }) => apiClient.patch(ENDPOINTS.ADMIN.BANNER_DETAIL(input.id), { isActive: input.isActive }),
    invalidateKeys: [['admin', 'banners']],
    successMessage: 'Banner status updated.',
  });

  const couponMutation = useToastMutation({
    mutationFn: async () => (await apiClient.post<CouponRow>(ENDPOINTS.ADMIN.COUPONS, {
      code: couponForm.code.trim().toUpperCase(), discountType: 'percent', discountValue: couponForm.discountValue,
      validFromUtc: new Date().toISOString(), validUntilUtc: new Date(Date.now() + 90 * 86400_000).toISOString(),
    })).data,
    invalidateKeys: [['admin', 'coupons']],
    successMessage: (created) => `Coupon ${created.code} created.`,
    onSuccess: () => { setDialogMode('none'); setCouponForm(EMPTY_COUPON_FORM); },
  });

  const toggleCouponMutation = useToastMutation({
    mutationFn: (input: { id: string; isActive: boolean }) => apiClient.patch(ENDPOINTS.ADMIN.COUPON_DETAIL(input.id), { isActive: input.isActive }),
    invalidateKeys: [['admin', 'coupons']],
    successMessage: 'Coupon status updated.',
  });

  const filteredBanners = useFilteredRows({ rows: banners, searchQuery, getSearchValues: (b) => [b.title] });
  const filteredCoupons = useFilteredRows({ rows: coupons, searchQuery, getSearchValues: (c) => [c.code] });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Growth & Promotions"
        title="CMS Banners & Promo Coupons"
        subtitle="Control featured homepage banners and global promotional coupon codes on the customer website."
        actions={
          <>
            <AppButton variant="secondary" onClick={() => setDialogMode('coupon')}>New Promo Coupon</AppButton>
            <AppButton icon="plus" onClick={() => setDialogMode('banner')}>New CMS Banner</AppButton>
          </>
        }
      />

      <DataTableCard
        title="Marketing & Content Management"
        tabs={[{ key: 'banners', label: 'CMS Banners' }, { key: 'coupons', label: 'Promo Coupons' }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder="Search banner title or coupon code..."
        searchValue={searchQuery} onSearchChange={setSearchQuery} onReset={resetFilters}
        isLoading={activeTab === 'banners' ? loadingBanners : loadingCoupons}
        errorMessage={
          activeTab === 'banners'
            ? (bannersError ? getErrorMessage(bannersError) : null)
            : (couponsError ? getErrorMessage(couponsError) : null)
        }
        onRetry={() => { void (activeTab === 'banners' ? refetchBanners() : refetchCoupons()); }}
        totalItems={activeTab === 'banners' ? filteredBanners.length : filteredCoupons.length}
        page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'banners' ? (
          <DataTable
            rows={filteredBanners} columns={BANNER_COLUMNS} rowKey={(b) => b.id} page={page} pageSize={pageSize} minWidthClass="min-w-[600px]"
            rowActions={(b) => [{ label: b.isActive ? 'Deactivate' : 'Activate', icon: 'sliders', onClick: () => toggleBannerMutation.mutate({ id: b.id, isActive: !b.isActive }) }]}
          />
        ) : (
          <DataTable
            rows={filteredCoupons} columns={COUPON_COLUMNS} rowKey={(c) => c.id} page={page} pageSize={pageSize} minWidthClass="min-w-[560px]"
            rowActions={(c) => [{ label: c.isActive ? 'Pause Coupon' : 'Activate Coupon', icon: 'tag', onClick: () => toggleCouponMutation.mutate({ id: c.id, isActive: !c.isActive }) }]}
          />
        )}
      </DataTableCard>

      <DynamicFormDialog
        open={dialogMode === 'banner'} onClose={() => setDialogMode('none')} title="Publish CMS Hero Banner" size="md" columns={1}
        form={bannerForm} fields={BANNER_FIELDS} submitLabel="Publish Banner" isPending={bannerMutation.isPending}
        submitDisabled={!bannerForm.title.trim()} onChange={setBannerForm} onSubmit={() => bannerMutation.mutate()}
      />

      <DynamicFormDialog
        open={dialogMode === 'coupon'} onClose={() => setDialogMode('none')} title="Create Promo Coupon" size="sm" columns={1}
        form={couponForm} fields={COUPON_FIELDS} submitLabel="Create Coupon" isPending={couponMutation.isPending}
        submitDisabled={!couponForm.code.trim() || !Number.isFinite(couponForm.discountValue) || couponForm.discountValue < 1 || couponForm.discountValue > 90}
        onChange={(next) => setCouponForm({ ...next, code: next.code.toUpperCase() })}
        onSubmit={() => couponMutation.mutate()}
      />
    </div>
  );
}
