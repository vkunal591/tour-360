'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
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

interface BranchGuideRow {
  id: string;
  fullName: string;
  email: string;
  phone?: string | null;
  category: string;
  languages: string[];
  specialisations?: string[];
  yearsExperience: number;
  verificationStatus: 'pending' | 'verified' | 'rejected' | 'suspended';
  availabilities?: Array<{
    id: string;
    dayOfWeek?: number | null;
    timezone: string;
    windowsJson?: Array<{ startLocal?: string; endLocal?: string }>;
  }>;
  user?: { fullName: string; email?: string };
}

interface DestinationOption {
  id: string;
  name: string;
  slug: string;
}

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function BranchGuidesContent() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const isGuideActor = useAuthStore((s) => s.user?.userType === 'guide');
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState(searchParams.get('status') ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setActiveTab(searchParams.get('status') ?? 'all');
    setPage(1);
  }, [searchParams]);

  const [dialogMode, setDialogMode] = useState<
    'none' | 'submitGuide' | 'availability' | 'changeReq'
  >('none');
  const [inspectGuide, setInspectGuide] = useState<BranchGuideRow | null>(null);

  const [guideName, setGuideName] = useState('');
  const [guideEmail, setGuideEmail] = useState('');
  const [guidePhone, setGuidePhone] = useState('');
  const [guideCategory, setGuideCategory] = useState('Historical Expert');
  const [guideSpecs, setGuideSpecs] = useState('Mughal Architecture, Live 360° Narration');
  const [guideExp, setGuideExp] = useState(4);

  const [selectedGuide, setSelectedGuide] = useState<BranchGuideRow | null>(null);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [startLocal, setStartLocal] = useState('09:00');
  const [endLocal, setEndLocal] = useState('17:00');
  const [timezone, setTimezone] = useState('Asia/Kolkata');

  const [destId, setDestId] = useState('');
  const [changeNote, setChangeNote] = useState('');

  const { data: guides = [], isLoading } = useQuery({
    queryKey: ['branch', 'guides'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchGuideRow[]>(ENDPOINTS.BRANCH.GUIDES)).data,
  });

  const { data: destinations = [] } = useQuery({
    queryKey: ['discovery', 'destinations-list'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<DestinationOption[]>(ENDPOINTS.DISCOVERY.DESTINATIONS)).data,
  });

  const filtered = useMemo(() => {
    return guides.filter((g) => {
      if (activeTab !== 'all' && g.verificationStatus !== activeTab) return false;
      const q = searchQuery.trim().toLowerCase();
      const name = (g.fullName || g.user?.fullName || '').toLowerCase();
      const email = (g.email || g.user?.email || '').toLowerCase();
      return !q || name.includes(q) || email.includes(q) || g.category.toLowerCase().includes(q);
    });
  }, [guides, activeTab, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  const submitGuideMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post<BranchGuideRow>(ENDPOINTS.BRANCH.GUIDES, {
        fullName: guideName.trim(),
        email: guideEmail.trim(),
        phone: guidePhone.trim() || undefined,
        category: guideCategory.trim(),
        languages: ['en', 'hi'],
        specialisations: guideSpecs
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        yearsExperience: guideExp,
      });
      return res.data;
    },
    onSuccess: () => {
      setDialogMode('none');
      setGuideName('');
      setGuideEmail('');
      setGuidePhone('');
      queryClient.invalidateQueries({ queryKey: ['branch', 'guides'] });
      pushToast({
        variant: 'success',
        message: 'Guide candidate submitted for Head Office verification.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const saveScheduleMutation = useMutation({
    mutationFn: async () => {
      if (!selectedGuide) return;
      await apiClient.post(ENDPOINTS.BRANCH.AVAILABILITY, {
        guideId: selectedGuide.id,
        dayOfWeek,
        windows: [{ startLocal, endLocal }],
        timezone: timezone.trim(),
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      queryClient.invalidateQueries({ queryKey: ['branch', 'guides'] });
      pushToast({ variant: 'success', message: 'Guide availability window updated.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const changeReqMutation = useMutation({
    mutationFn: async () => {
      const targetDestId = destId || destinations[0]?.id;
      if (!targetDestId) throw new Error('Select a destination');
      await apiClient.post(ENDPOINTS.BRANCH.DESTINATION_CHANGE_REQUEST(targetDestId), {
        proposedPatch: { summaryNote: changeNote.trim() },
      });
    },
    onSuccess: () => {
      setDialogMode('none');
      setChangeNote('');
      pushToast({
        variant: 'success',
        message: 'Destination correction request sent to Head Office.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">
            {isGuideActor
              ? 'My Availability Schedule'
              : 'Local Guides, Availability & Destination Proposals'}
          </h1>
          <p className="text-xs text-text-muted">
            {isGuideActor
              ? 'Manage your recurring weekly operating windows and review your verified guide profile.'
              : 'Onboard standalone guides (verified centrally by Head Office), maintain schedules, and propose destination corrections.'}
          </p>
        </div>
        {!isGuideActor && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setDialogMode('changeReq')}
              className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
            >
              Propose Destination Edit
            </button>
            <button
              type="button"
              onClick={() => setDialogMode('submitGuide')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
            >
              <AppIcon name="plus" size={14} />
              <span>Submit Guide Candidate</span>
            </button>
          </div>
        )}
      </div>

      <DataTableCard
        title={isGuideActor ? 'My Schedule & Verification Status' : 'Branch Guide Roster'}
        tabs={[
          { key: 'all', label: 'All Guides' },
          { key: 'verified', label: 'Verified' },
          { key: 'pending', label: 'Pending Verification' },
          { key: 'suspended', label: 'Suspended' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search guide name, email, or specialisation..."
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
        <table className="w-full min-w-[660px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Guide</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Schedule Windows</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((g) => {
              const name = g.fullName || g.user?.fullName || g.id;
              const email = g.email || g.user?.email || '—';
              const avSummary =
                (g.availabilities ?? [])
                  .slice(0, 2)
                  .map((a) => {
                    const day = a.dayOfWeek !== null && a.dayOfWeek !== undefined ? WEEKDAY_NAMES[a.dayOfWeek] : 'Date';
                    const win = a.windowsJson?.[0];
                    return win ? `${day} ${win.startLocal}-${win.endLocal}` : day;
                  })
                  .join(' · ') || 'No windows set';
              return (
                <tr key={g.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-text-primary">{name}</p>
                    <p className="text-[11px] text-text-muted">{email} · {g.yearsExperience} yrs</p>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{g.category}</td>
                  <td className="px-4 py-3 font-mono text-[11px] text-text-muted">{avSummary}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={g.verificationStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Inspect Profile',
                          icon: 'eye',
                          onClick: () => setInspectGuide(g),
                        },
                        {
                          label: 'Add Availability Window',
                          icon: 'calendar',
                          onClick: () => {
                            setSelectedGuide(g);
                            setDialogMode('availability');
                          },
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

      {/* Submit Guide Candidate */}
      <ResponsiveDialog
        open={dialogMode === 'submitGuide'}
        onClose={() => setDialogMode('none')}
        title="Submit Local Guide Candidate"
        subtitle="Creates a standalone Guide record in PostgreSQL for Head Office verification."
        size="md"
        footer={
          <button
            type="button"
            disabled={!guideName.trim() || !guideEmail.trim() || submitGuideMutation.isPending}
            onClick={() => submitGuideMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {submitGuideMutation.isPending ? 'Submitting...' : 'Submit for Verification'}
          </button>
        }
      >
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div>
            <label className="font-semibold text-text-secondary">Full Name</label>
            <input
              value={guideName}
              onChange={(e) => setGuideName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Work Email</label>
            <input
              type="email"
              value={guideEmail}
              onChange={(e) => setGuideEmail(e.target.value)}
              placeholder="guide.name@tour360.com"
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Phone (Optional)</label>
            <input
              value={guidePhone}
              onChange={(e) => setGuidePhone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Experience (Years)</label>
            <input
              type="number"
              min={0}
              value={guideExp}
              onChange={(e) => setGuideExp(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Category</label>
            <input
              value={guideCategory}
              onChange={(e) => setGuideCategory(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Specialisations (comma-separated)</label>
            <input
              value={guideSpecs}
              onChange={(e) => setGuideSpecs(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      {/* Availability Modal */}
      <ResponsiveDialog
        open={dialogMode === 'availability'}
        onClose={() => setDialogMode('none')}
        title={`Schedule Window · ${selectedGuide?.fullName ?? ''}`}
        size="sm"
        footer={
          <button
            type="button"
            disabled={saveScheduleMutation.isPending}
            onClick={() => saveScheduleMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Save Availability
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Day of Week</label>
            <select
              value={dayOfWeek}
              onChange={(e) => setDayOfWeek(Number(e.target.value))}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {WEEKDAY_NAMES.map((name, idx) => (
                <option key={name} value={idx}>{name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-text-secondary">Start (HH:MM)</label>
              <input
                value={startLocal}
                onChange={(e) => setStartLocal(e.target.value)}
                placeholder="09:00"
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">End (HH:MM)</label>
              <input
                value={endLocal}
                onChange={(e) => setEndLocal(e.target.value)}
                placeholder="17:00"
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">IANA Timezone</label>
            <input
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      {/* Propose Destination Edit */}
      <ResponsiveDialog
        open={dialogMode === 'changeReq'}
        onClose={() => setDialogMode('none')}
        title="Propose Central Destination Correction"
        size="md"
        footer={
          <button
            type="button"
            disabled={!changeNote.trim() || destinations.length === 0 || changeReqMutation.isPending}
            onClick={() => changeReqMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            Submit Change Request
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Published Destination</label>
            <select
              value={destId || destinations[0]?.id || ''}
              onChange={(e) => setDestId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Correction Proposal</label>
            <textarea
              rows={3}
              value={changeNote}
              onChange={(e) => setChangeNote(e.target.value)}
              placeholder="Explain schedule, monument access, or gate timing update..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectGuide)}
        onClose={() => setInspectGuide(null)}
        title={inspectGuide?.fullName ?? ''}
        size="md"
      >
        {inspectGuide && (
          <DetailGrid
            fields={[
              { label: 'Name', value: inspectGuide.fullName },
              { label: 'Email', value: inspectGuide.email },
              { label: 'Category', value: inspectGuide.category },
              { label: 'Status', value: <StatusBadge status={inspectGuide.verificationStatus} /> },
            ]}
            rawData={inspectGuide}
          />
        )}
      </ResponsiveDialog>
    </div>
  );
}

export default function BranchGuidesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <BranchGuidesContent />
    </Suspense>
  );
}
