'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ApprovalStatus,
  CurrencyCode,
  DELIVERY_MODES,
  ENDPOINTS,
  EXPERIENCE_TYPES,
  QUERY_KEYS,
  SUPPORTED_CURRENCY_CODES,
  TOAST_KEYS,
  TourPackageSubmissionValues,
  tourPackageSubmissionSchema,
} from '@tour360/shared-contracts';
import { MoneyInputField, SelectField, TextInputField } from '@/components/forms/FormField';
import { AppIcon } from '@/components/ui/AppIcon';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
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
  parentId?: string | null;
}

interface BranchSubmissionsPayload {
  destinations: Array<{ id: string; name: string; timezone: string; approvalStatus: ApprovalStatus }>;
  packages: Array<{
    id: string;
    title: string;
    experienceType: string;
    basePriceMinor: number;
    baseCurrency?: CurrencyCode;
    approvalStatus: ApprovalStatus;
  }>;
  products: Array<{
    id: string;
    sku: string;
    title: string;
    basePriceMinor: number;
    baseCurrency?: CurrencyCode;
    approvalStatus: ApprovalStatus;
  }>;
}

interface UnifiedSubmission {
  id: string;
  entityType: 'destination' | 'package' | 'product';
  title: string;
  meta: string;
  approvalStatus: ApprovalStatus;
}

function BranchSubmissionsContent() {
  const { t, formatPrice, getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('tab') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialogMode, setDialogMode] = useState<'none' | 'package' | 'destination' | 'product'>('none');
  const [inspectItem, setInspectItem] = useState<UnifiedSubmission | null>(null);

  useEffect(() => {
    setActiveTab(searchParams.get('tab') ?? 'all');
    setPage(1);
  }, [searchParams]);

  // Branch Destination State
  const [destName, setDestName] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [cityId, setCityId] = useState('');
  const [destSummary, setDestSummary] = useState('');
  const [filmingConsent, setFilmingConsent] = useState(true);

  // Branch Product State
  const [prodDestId, setProdDestId] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodTitle, setProdTitle] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPriceMinor, setProdPriceMinor] = useState(2500);
  const [prodCurrency, setProdCurrency] = useState<CurrencyCode>('USD');
  const [prodWeight, setProdWeight] = useState(400);

  const { data, isLoading } = useQuery({
    queryKey: QUERY_KEYS.branchSubmissions(),
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<BranchSubmissionsPayload>(ENDPOINTS.BRANCH.SUBMISSIONS)).data,
  });

  const { data: destinations = [] } = useQuery({
    queryKey: ['discovery', 'destinations-options'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string }>>(ENDPOINTS.DISCOVERY.DESTINATIONS))
        .data,
  });

  const { data: geoNodes = [] } = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const countries = geoNodes.filter((g) => g.nodeType === 'country');
  const states = geoNodes.filter((g) => g.nodeType === 'state' && (!countryId || g.parentId === countryId));
  const cities = geoNodes.filter((g) => g.nodeType === 'city' && (!stateId || g.parentId === stateId));

  const submissions: UnifiedSubmission[] = useMemo(() => {
    if (!data) return [];
    return [
      ...(data.destinations ?? []).map((d) => ({
        id: d.id,
        entityType: 'destination' as const,
        title: d.name,
        meta: d.timezone,
        approvalStatus: d.approvalStatus,
      })),
      ...(data.packages ?? []).map((p) => ({
        id: p.id,
        entityType: 'package' as const,
        title: p.title,
        meta: `${p.experienceType.toUpperCase()} · ${formatPrice(p.basePriceMinor, p.baseCurrency ?? 'INR')}`,
        approvalStatus: p.approvalStatus,
      })),
      ...(data.products ?? []).map((pr) => ({
        id: pr.id,
        entityType: 'product' as const,
        title: pr.title,
        meta: `${pr.sku} · ${formatPrice(pr.basePriceMinor, pr.baseCurrency ?? 'USD')}`,
        approvalStatus: pr.approvalStatus,
      })),
    ];
  }, [data, formatPrice]);

  const {
    register,
    control,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TourPackageSubmissionValues>({
    resolver: zodResolver(tourPackageSubmissionSchema),
    defaultValues: {
      destinationId: destinations[0]?.id ?? '',
      experienceType: '360',
      deliveryMode: 'live',
      bookingModes: ['group', 'private'],
      durationMinutes: 60,
      minParticipants: 1,
      maxParticipants: 20,
      basePriceMinor: 99900,
      baseCurrency: 'INR',
      supportedLanguages: ['en'],
    },
  });

  const selectedCurrency = (watch('baseCurrency') ?? 'INR') as CurrencyCode;

  const submitPkgMutation = useMutation({
    mutationFn: async (values: TourPackageSubmissionValues) => {
      await apiClient.post(ENDPOINTS.BRANCH.TOUR_PACKAGES(values.destinationId), values);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.branchSubmissions() });
      setDialogMode('none');
      reset();
      pushToast({ variant: 'success', message: t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING) });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const submitDestMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.BRANCH.DESTINATIONS, {
        name: destName.trim(),
        countryId,
        stateId,
        cityId,
        timezone: 'Asia/Kolkata',
        categories: ['heritage', '360'],
        summary: destSummary.trim(),
        filmingPermissionConfirmed: filmingConsent,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.branchSubmissions() });
      setDialogMode('none');
      setDestName('');
      setDestSummary('');
      pushToast({ variant: 'success', message: t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING) });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const submitProductMutation = useMutation({
    mutationFn: async () => {
      await apiClient.post(ENDPOINTS.BRANCH.PRODUCTS, {
        destinationId: prodDestId || destinations[0]?.id,
        sku: prodSku.trim().toUpperCase(),
        title: prodTitle.trim(),
        category: 'handicraft',
        description: prodDesc.trim(),
        basePriceMinor: prodPriceMinor,
        baseCurrency: prodCurrency,
        weightGrams: prodWeight,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.branchSubmissions() });
      setDialogMode('none');
      setProdSku('');
      setProdTitle('');
      setProdDesc('');
      pushToast({ variant: 'success', message: t(TOAST_KEYS.BRANCH_SUBMISSION_PENDING) });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return submissions.filter((s) => {
      if (activeTab === 'pending_approval' && s.approvalStatus !== 'pending_approval') return false;
      if (
        (activeTab === 'destination' || activeTab === 'package' || activeTab === 'product') &&
        s.entityType !== activeTab
      ) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      return !q || s.title.toLowerCase().includes(q) || s.meta.toLowerCase().includes(q);
    });
  }, [submissions, activeTab, searchQuery]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Company-Owned Branch Content Submissions
          </h1>
          <p className="text-xs text-text-muted">
            All branch-created destinations, tour packages, and products enter `pending_approval` until approved by Head Office.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDialogMode('destination')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            + Destination
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('product')}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            + Product
          </button>
          <button
            type="button"
            onClick={() => setDialogMode('package')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>Submit Tour Package</span>
          </button>
        </div>
      </div>

      <DataTableCard
        title="Branch Submission History"
        tabs={[
          { key: 'all', label: 'All Items' },
          { key: 'pending_approval', label: 'Pending Approval' },
          { key: 'destination', label: 'Destinations' },
          { key: 'package', label: 'Packages' },
          { key: 'product', label: 'Products' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search submitted title or metadata..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Entity</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Details</th>
              <th className="px-4 py-3">Approval Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginateRows(filtered, page, pageSize).map((s) => (
              <tr key={`${s.entityType}-${s.id}`} className="hover:bg-elevated/40">
                <td className="px-4 py-3 uppercase font-semibold text-primary">{s.entityType}</td>
                <td className="px-4 py-3 font-semibold text-text-primary">{s.title}</td>
                <td className="px-4 py-3 text-text-secondary">{s.meta}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={s.approvalStatus} />
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      { label: 'Inspect Details', icon: 'eye', onClick: () => setInspectItem(s) },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      {/* Tour Package Form */}
      <ResponsiveDialog
        open={dialogMode === 'package'}
        onClose={() => setDialogMode('none')}
        title="Submit New Tour Package for Approval"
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
              type="submit"
              form="branch-submission-form"
              disabled={submitPkgMutation.isPending}
              className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {submitPkgMutation.isPending ? 'Submitting...' : 'Submit for Approval'}
            </button>
          </>
        }
      >
        <form
          id="branch-submission-form"
          onSubmit={handleSubmit((v) => submitPkgMutation.mutate(v))}
          className="grid gap-4 sm:grid-cols-2"
        >
          <SelectField
            label="Destination"
            registration={register('destinationId')}
            options={destinations.map((d) => ({ value: d.id, label: d.name }))}
            error={errors.destinationId}
            required
          />
          <TextInputField
            label="Package Title"
            placeholder="e.g. Mehtab Bagh Sunset 360° Walk"
            registration={register('title')}
            error={errors.title}
            required
          />
          <SelectField
            label="Experience Type"
            registration={register('experienceType')}
            options={EXPERIENCE_TYPES.map((e) => ({ value: e, label: e.toUpperCase() }))}
            error={errors.experienceType}
            required
          />
          <SelectField
            label="Delivery Mode"
            registration={register('deliveryMode')}
            options={DELIVERY_MODES.map((m) => ({ value: m, label: m.toUpperCase() }))}
            error={errors.deliveryMode}
            required
          />
          <TextInputField
            label="Duration (Minutes)"
            type="number"
            registration={register('durationMinutes')}
            error={errors.durationMinutes}
            required
          />
          <SelectField
            label="Base Currency"
            registration={register('baseCurrency')}
            options={SUPPORTED_CURRENCY_CODES.map((c) => ({ value: c, label: c }))}
            error={errors.baseCurrency}
            required
          />
          <div className="sm:col-span-2">
            <MoneyInputField
              label="Base Price (Integer Minor Units)"
              name="basePriceMinor"
              control={control}
              currency={selectedCurrency}
              error={errors.basePriceMinor}
              required
            />
          </div>
        </form>
      </ResponsiveDialog>

      {/* Branch Destination Form */}
      <ResponsiveDialog
        open={dialogMode === 'destination'}
        onClose={() => setDialogMode('none')}
        title="Submit Branch Destination for Approval"
        size="lg"
        footer={
          <button
            type="button"
            disabled={
              !destName.trim() ||
              !countryId ||
              !stateId ||
              !cityId ||
              destSummary.trim().length < 20 ||
              !filmingConsent ||
              submitDestMutation.isPending
            }
            onClick={() => submitDestMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Submit Destination
          </button>
        }
      >
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Destination Name</label>
            <input
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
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
                <option key={c.id} value={c.id}>{c.name}</option>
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
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">City</label>
            <select
              value={cityId}
              onChange={(e) => setCityId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select City...</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Summary (min 20 chars)</label>
            <textarea
              rows={3}
              value={destSummary}
              onChange={(e) => setDestSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              checked={filmingConsent}
              onChange={(e) => setFilmingConsent(e.target.checked)}
              className="h-4 w-4 accent-[#1677FF]"
            />
            <span className="text-text-secondary">Confirm local filming permit &amp; site consent verified</span>
          </label>
        </div>
      </ResponsiveDialog>

      {/* Branch Product Form */}
      <ResponsiveDialog
        open={dialogMode === 'product'}
        onClose={() => setDialogMode('none')}
        title="Submit Branch Handicraft / Product"
        size="md"
        footer={
          <button
            type="button"
            disabled={
              !prodSku.trim() ||
              !prodTitle.trim() ||
              prodDesc.trim().length < 15 ||
              submitProductMutation.isPending
            }
            onClick={() => submitProductMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Submit Product
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Linked Destination</label>
            <select
              value={prodDestId || destinations[0]?.id || ''}
              onChange={(e) => setProdDestId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-text-secondary">SKU</label>
              <input
                value={prodSku}
                onChange={(e) => setProdSku(e.target.value)}
                placeholder="BR-CRAFT-01"
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Weight (g)</label>
              <input
                type="number"
                value={prodWeight}
                onChange={(e) => setProdWeight(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Product Title</label>
            <input
              value={prodTitle}
              onChange={(e) => setProdTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-text-secondary">Price (Minor)</label>
              <input
                type="number"
                value={prodPriceMinor}
                onChange={(e) => setProdPriceMinor(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Currency</label>
              <select
                value={prodCurrency}
                onChange={(e) => setProdCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
              </select>
            </div>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Description (min 15 chars)</label>
            <textarea
              rows={2}
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectItem)}
        onClose={() => setInspectItem(null)}
        title={inspectItem?.title ?? ''}
        size="md"
      >
        {inspectItem && (
          <DetailGrid
            fields={[
              { label: 'ID', value: inspectItem.id, mono: true },
              { label: 'Type', value: inspectItem.entityType.toUpperCase() },
              { label: 'Summary', value: inspectItem.meta },
              { label: 'Approval Status', value: <StatusBadge status={inspectItem.approvalStatus} /> },
            ]}
            rawData={inspectItem}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function BranchSubmissionsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchSubmissionsContent />
    </Suspense>
  );
}
