'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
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

interface GuideRecord {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  category: string;
  languages: string[];
  specialisations?: string[];
  yearsExperience: number;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'suspended';
  ratingAvg?: number;
  punctualityScore?: number;
  createdAtUtc?: string;
  user?: { fullName: string; email?: string };
  branch?: { name: string; branchCode: string };
}

function AdminGuidesContent() {
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('status') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [inspectGuide, setInspectGuide] = useState<GuideRecord | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    guide: GuideRecord;
    status: 'rejected' | 'suspended';
  } | null>(null);
  const [onboardOpen, setOnboardOpen] = useState(false);
  const [branchId, setBranchId] = useState('');
  const [guideName, setGuideName] = useState('');
  const [guideEmail, setGuideEmail] = useState('');
  const [guidePhone, setGuidePhone] = useState('');
  const [guidePassword, setGuidePassword] = useState('');
  const [guideCategory, setGuideCategory] = useState('Historical Expert');
  const [guideLanguages, setGuideLanguages] = useState('en, hi');
  const [guideSpecs, setGuideSpecs] = useState('Live 360° Narration, Heritage');
  const [guideExp, setGuideExp] = useState(4);
  const [guideStatus, setGuideStatus] = useState<'verified' | 'pending'>('verified');

  useEffect(() => {
    setActiveTab(searchParams.get('status') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const { data: guides = [], isLoading } = useQuery({
    queryKey: ['admin', 'guides'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<GuideRecord[]>(ENDPOINTS.ADMIN.GUIDES)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string; branchCode: string }>>(ENDPOINTS.ADMIN.BRANCHES))
        .data,
  });

  const onboardMutation = useMutation({
    mutationFn: async () => {
      const targetBranchId = branchId || branches[0]?.id;
      if (!targetBranchId) throw new Error('Select a branch for this guide');
      await apiClient.post(ENDPOINTS.ADMIN.GUIDES, {
        branchId: targetBranchId,
        fullName: guideName.trim(),
        email: guideEmail.trim(),
        phone: guidePhone.trim() || undefined,
        password: guidePassword || undefined,
        category: guideCategory.trim(),
        languages: guideLanguages
          .split(',')
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean),
        specialisations: guideSpecs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        yearsExperience: guideExp,
        verificationStatus: guideStatus,
      });
    },
    onSuccess: () => {
      setOnboardOpen(false);
      setGuideName('');
      setGuideEmail('');
      setGuidePhone('');
      setGuidePassword('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'guides'] });
      pushToast({ variant: 'success', message: 'Guide onboarded successfully.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const verifyMutation = useMutation({
    mutationFn: async (params: { id: string; status: 'verified' | 'rejected' | 'suspended' }) => {
      if (params.status === 'suspended') {
        await apiClient.patch(`${ENDPOINTS.ADMIN.GUIDES}/${params.id}/suspend`, {});
      } else {
        await apiClient.patch(ENDPOINTS.ADMIN.GUIDE_VERIFY(params.id), { status: params.status });
      }
      return params;
    },
    onSuccess: ({ status }) => {
      setConfirmAction(null);
      queryClient.invalidateQueries({ queryKey: ['admin', 'guides'] });
      pushToast({ variant: 'success', message: `Guide status updated to ${status}.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return guides.filter((g) => {
      if (activeTab !== 'all' && g.verificationStatus !== activeTab) return false;
      const iso = String(g.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      const q = searchQuery.trim().toLowerCase();
      const name = (g.fullName || g.user?.fullName || '').toLowerCase();
      const email = (g.email || g.user?.email || '').toLowerCase();
      return (
        !q ||
        name.includes(q) ||
        email.includes(q) ||
        g.category.toLowerCase().includes(q) ||
        (g.branch?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [guides, activeTab, dateRange, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            Guide Verification &amp; Credentials
          </h1>
          <p className="text-xs text-text-muted">
            Standalone authenticated guides require Head Office verification before leading live 2D/360°/WebXR tours.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOnboardOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white hover:bg-accent-hover"
        >
          <AppIcon name="plus" className="h-4 w-4" />
          Onboard Guide
        </button>
      </div>

      <DataTableCard
        title="Tour Guide Candidates"
        tabs={[
          { key: 'all', label: 'All Guides' },
          {
            key: 'pending',
            label: 'Pending Verification',
            badgeCount: guides.filter((g) => g.verificationStatus === 'pending').length,
          },
          { key: 'verified', label: 'Verified' },
          { key: 'rejected', label: 'Rejected' },
          { key: 'suspended', label: 'Suspended' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search guide name, email, branch, or category..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Guide</th>
              <th className="px-4 py-3">Specialisation</th>
              <th className="px-4 py-3">Operating Branch</th>
              <th className="px-4 py-3">Languages &amp; Exp</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((g) => {
              const name = g.fullName || g.user?.fullName || g.id;
              const email = g.email || g.user?.email || '—';
              return (
                <tr key={g.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{name}</p>
                    <p className="text-[11px] text-text-muted">{email}</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{g.category}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    {g.branch?.name ?? 'Branch'} ({g.branch?.branchCode ?? '—'})
                  </td>
                  <td className="px-4 py-3 text-text-muted">
                    {g.languages.join(', ').toUpperCase()} · {g.yearsExperience} yrs
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={g.verificationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Credentials', icon: 'eye', onClick: () => setInspectGuide(g) },
                        {
                          label: 'Verify Guide',
                          icon: 'check',
                          variant: 'success',
                          hidden: g.verificationStatus === 'verified',
                          onClick: () => verifyMutation.mutate({ id: g.id, status: 'verified' }),
                        },
                        {
                          label: 'Reject Application',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: g.verificationStatus !== 'pending',
                          onClick: () => setConfirmAction({ guide: g, status: 'rejected' }),
                        },
                        {
                          label: 'Suspend Guide',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: g.verificationStatus !== 'verified',
                          onClick: () => setConfirmAction({ guide: g, status: 'suspended' }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </DataTableCard>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction) {
            verifyMutation.mutate({
              id: confirmAction.guide.id,
              status: confirmAction.status,
            });
          }
        }}
        title={`${confirmAction?.status === 'suspended' ? 'Suspend' : 'Reject'} Guide · ${confirmAction?.guide.fullName ?? ''}`}
        description={
          confirmAction?.status === 'suspended'
            ? 'Suspending this guide revokes their live broadcasting permissions immediately.'
            : 'Reject this guide verification application.'
        }
        confirmLabel={confirmAction?.status === 'suspended' ? 'Suspend Guide' : 'Reject Application'}
        variant="danger"
        isPending={verifyMutation.isPending}
      />

      <ResponsiveDialog
        open={Boolean(inspectGuide)}
        onClose={() => setInspectGuide(null)}
        title={`Guide Profile · ${inspectGuide?.fullName || inspectGuide?.user?.fullName || ''}`}
        size="md"
      >
        {inspectGuide && (
          <DetailGrid
            fields={[
              { label: 'Full Name', value: inspectGuide.fullName || inspectGuide.user?.fullName },
              { label: 'Email', value: inspectGuide.email || inspectGuide.user?.email },
              { label: 'Phone', value: inspectGuide.phone ?? '—' },
              { label: 'Category', value: inspectGuide.category },
              { label: 'Experience', value: `${inspectGuide.yearsExperience} years` },
              { label: 'Languages', value: inspectGuide.languages.join(', ').toUpperCase() },
              { label: 'Rating / Punctuality', value: `${inspectGuide.ratingAvg ?? 0} ★ · ${inspectGuide.punctualityScore ?? 100}%` },
              { label: 'Status', value: <StatusBadge status={inspectGuide.verificationStatus} /> },
            ]}
            rawData={inspectGuide}
          />
        )}
      </ResponsiveDialog>

      <ResponsiveDialog
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        title="Onboard Guide from Head Office"
        size="md"
      >
        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Operating Branch</span>
              <select
                value={branchId || branches[0]?.id || ''}
                onChange={(e) => setBranchId(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.branchCode})
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Verification Status</span>
              <select
                value={guideStatus}
                onChange={(e) => setGuideStatus(e.target.value as 'verified' | 'pending')}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              >
                <option value="verified">Verified Immediately</option>
                <option value="pending">Pending Review</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Full Name</span>
              <input
                value={guideName}
                onChange={(e) => setGuideName(e.target.value)}
                placeholder="e.g. Kabir Sharma"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Email</span>
              <input
                type="email"
                value={guideEmail}
                onChange={(e) => setGuideEmail(e.target.value)}
                placeholder="guide.name@tour360.com"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Phone (optional)</span>
              <input
                value={guidePhone}
                onChange={(e) => setGuidePhone(e.target.value)}
                placeholder="+91 98..."
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Initial Password</span>
              <input
                type="password"
                value={guidePassword}
                onChange={(e) => setGuidePassword(e.target.value)}
                placeholder="Defaults to Tour360!Guide2026"
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Category</span>
              <input
                value={guideCategory}
                onChange={(e) => setGuideCategory(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Years Experience</span>
              <input
                type="number"
                min={0}
                value={guideExp}
                onChange={(e) => setGuideExp(Number(e.target.value))}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Languages (comma separated)</span>
              <input
                value={guideLanguages}
                onChange={(e) => setGuideLanguages(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-text-secondary">Specialisations</span>
              <input
                value={guideSpecs}
                onChange={(e) => setGuideSpecs(e.target.value)}
                className="w-full rounded-lg border border-border bg-canvas px-3 py-2 text-text-primary outline-none focus:border-accent"
              />
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOnboardOpen(false)}
              className="rounded-lg border border-border px-3 py-1.5 font-medium text-text-secondary hover:bg-elevated"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!guideName.trim() || !guideEmail.trim() || onboardMutation.isPending}
              onClick={() => onboardMutation.mutate()}
              className="rounded-lg bg-accent px-4 py-1.5 font-semibold text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {onboardMutation.isPending ? 'Onboarding...' : 'Create Guide'}
            </button>
          </div>
        </div>
      </ResponsiveDialog>
    </div>
  );
}

export default function AdminGuidesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminGuidesContent />
    </Suspense>
  );
}
