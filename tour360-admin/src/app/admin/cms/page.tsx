'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface CouponRow {
  id: string;
  code: string;
  discountType: 'percent' | 'fixed_minor';
  discountValue: number;
  currency: string;
  usedCount: number;
  maxUses: number;
  isActive: boolean;
}

interface BannerRow {
  id: string;
  placement: string;
  title: string;
  subtitle?: string | null;
  ctaUrl?: string | null;
  isActive: boolean;
}

function AdminCmsAndCouponsContent() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'banners');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'banners');
    setPage(1);
  }, [searchParams]);

  const [dialogMode, setDialogMode] = useState<'none' | 'banner' | 'coupon'>('none');
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [discountValue, setDiscountValue] = useState(15);

  const { data: banners = [], isLoading: loadingBanners } = useQuery({
    queryKey: ['admin', 'banners'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BannerRow[]>('/api/v1/cms/banners')).data,
  });

  const { data: coupons = [], isLoading: loadingCoupons } = useQuery({
    queryKey: ['admin', 'coupons'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<CouponRow[]>(ENDPOINTS.ADMIN.COUPONS)).data,
  });

  const bannerMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<BannerRow>('/api/v1/admin/cms/banners', {
        placement: 'hero',
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim() || undefined,
        ctaUrl: '/tours',
      });
      return res.data;
    },
    onSuccess: () => {
      setDialogMode('none');
      setBannerTitle('');
      setBannerSubtitle('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      pushToast({ variant: 'success', message: 'CMS banner published cleanly.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const toggleBannerMutation = useMutation({
    mutationFn: async (input: { id: string; isActive: boolean }) => {
      await apiClient.patch(`/api/v1/admin/cms/banners/${input.id}`, {
        isActive: input.isActive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'banners'] });
      pushToast({ variant: 'success', message: 'Banner status updated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const couponMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<CouponRow>(ENDPOINTS.ADMIN.COUPONS, {
        code: couponCode.trim().toUpperCase(),
        discountType: 'percent',
        discountValue,
        validFromUtc: new Date().toISOString(),
        validUntilUtc: new Date(Date.now() + 90 * 86400_000).toISOString(),
      });
      return res.data;
    },
    onSuccess: (created) => {
      setDialogMode('none');
      setCouponCode('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      pushToast({ variant: 'success', message: `Coupon ${created.code} created.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const toggleCouponMutation = useMutation({
    mutationFn: async (input: { id: string; isActive: boolean }) => {
      await apiClient.patch(`${ENDPOINTS.ADMIN.COUPONS}/${input.id}`, {
        isActive: input.isActive,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
      pushToast({ variant: 'success', message: 'Coupon status updated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filteredBanners = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return banners.filter((b) => !q || b.title.toLowerCase().includes(q));
  }, [banners, searchQuery]);

  const filteredCoupons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return coupons.filter((c) => !q || c.code.toLowerCase().includes(q));
  }, [coupons, searchQuery]);

  const pagedBanners = paginateRows(filteredBanners, page, pageSize);
  const pagedCoupons = paginateRows(filteredCoupons, page, pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            CMS Banners &amp; Promo Coupons
          </h1>
          <p className="text-xs text-text-muted">
            Control featured homepage banners and global promotional coupon codes on the customer website.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialogMode('coupon')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            New Promo Coupon
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('banner')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>New CMS Banner</span>
          </button>
        </div>
      </div>

      <DataTableCard
        title="Marketing & Content Management"
        tabs={[
          { key: 'banners', label: 'CMS Banners' },
          { key: 'coupons', label: 'Promo Coupons' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search banner title or coupon code..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onReset={() => {
          setSearchQuery('');
          setPage(1);
        }}
        isLoading={activeTab === 'banners' ? loadingBanners : loadingCoupons}
        totalItems={activeTab === 'banners' ? filteredBanners.length : filteredCoupons.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'banners' ? (
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Placement</th>
                <th className="px-4 py-3">Banner Headline</th>
                <th className="px-4 py-3">Target Route</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedBanners.map((b) => (
                <tr key={b.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 uppercase font-semibold text-primary">{b.placement}</td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{b.title}</p>
                    <p className="text-[11px] text-text-muted">{b.subtitle}</p>
                  </td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{b.ctaUrl ?? '/'}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={b.isActive ? 'active' : 'suspended'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: b.isActive ? 'Deactivate' : 'Activate',
                          icon: 'sliders',
                          onClick: () =>
                            toggleBannerMutation.mutate({ id: b.id, isActive: !b.isActive }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Coupon Code</th>
                <th className="px-4 py-3">Discount</th>
                <th className="px-4 py-3">Redemptions</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {pagedCoupons.map((c) => (
                <tr key={c.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-mono font-bold text-text-primary">{c.code}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {c.discountType === 'percent'
                      ? `${c.discountValue}% discount`
                      : `${c.currency} ${(c.discountValue / 100).toFixed(2)}`}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-muted">
                    {c.usedCount} / {c.maxUses}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={c.isActive ? 'active' : 'suspended'} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: c.isActive ? 'Pause Coupon' : 'Activate Coupon',
                          icon: 'tag',
                          onClick: () =>
                            toggleCouponMutation.mutate({ id: c.id, isActive: !c.isActive }),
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

      <ResponsiveDialog
        open={dialogMode === 'banner'}
        onClose={() => setDialogMode('none')}
        title="Publish CMS Hero Banner"
        size="md"
        footer={
          <button
            type="button"
            disabled={!bannerTitle.trim() || bannerMutation.isPending}
            onClick={() => bannerMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Publish Banner
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Headline</label>
            <input
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Subtitle</label>
            <input
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={dialogMode === 'coupon'}
        onClose={() => setDialogMode('none')}
        title="Create Promo Coupon"
        size="sm"
        footer={
          <button
            type="button"
            disabled={!couponCode.trim() || couponMutation.isPending}
            onClick={() => couponMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Create Coupon
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Coupon Code</label>
            <input
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Percentage Discount (%)</label>
            <input
              type="number"
              min={1}
              max={90}
              value={discountValue}
              onChange={(e) => setDiscountValue(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminCmsAndCouponsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminCmsAndCouponsContent />
    </Suspense>
  );
}
