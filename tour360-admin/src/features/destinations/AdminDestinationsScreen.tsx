'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTableCard } from '@/components/ui/DataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { uploadDestinationOwnerFiles, useDestinationsCatalogQueries } from './destinations.api';
import { createEmptyPackageForm, createInitialSessionForm, DestRow, EMPTY_DEST_FORM, PackageRow, toLocalDateTimeInput } from './destinations.model';
import { DestinationFormDialog } from './helpers/DestinationFormDialog';
import { DestinationsTabTable } from './helpers/DestinationsTabTable';
import { buildDestinationPayload, buildPackagePayload, buildSessionPayload } from './helpers/destinationsPayload.helper';
import { PackageFormDialog } from './helpers/PackageFormDialog';
import { PackagesTabTable } from './helpers/PackagesTabTable';
import { SessionFormDialog } from './helpers/SessionFormDialog';
import { ChangeRequestsTabTable, SessionsTabTable } from './helpers/SessionsRequestsTables';

export function AdminDestinationsScreen() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const { activeTab, setActiveTab, searchQuery, setSearchQuery, statusFilter, setStatusFilter, dateRange, setDateRange, page, setPage, pageSize, setPageSize, resetFilters } = useTableQueryState({ initialTab: 'destinations' });

  useEffect(() => {
    const req = searchParams.get('tab') ?? 'destinations';
    setActiveTab(['destinations', 'packages', 'sessions', 'change_requests'].includes(req) ? req : 'destinations');
  }, [searchParams, setActiveTab]);

  const [dialogMode, setDialogMode] = useState<'none' | 'destination' | 'package' | 'session'>('none');
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'destination' | 'package' | 'session'; id: string; label: string } | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ id: string; label: string; decision: 'approved' | 'rejected' } | null>(null);
  const [destForm, setDestForm] = useState(EMPTY_DEST_FORM);
  const [pkgForm, setPkgForm] = useState(() => createEmptyPackageForm());
  const [sesForm, setSesForm] = useState(() => createInitialSessionForm());
  const [destinationFiles, setDestinationFiles] = useState<File[]>([]);
  const [packageFiles, setPackageFiles] = useState<File[]>([]);
  const [uploadState, setUploadState] = useState<{ current: number; total: number } | null>(null);

  const { destinations, packages, sessions, changeRequests, geoNodes, branches, guides, isLoading, error, refetch } = useDestinationsCatalogQueries(accessToken);

  const saveDestinationMutation = useToastMutation({
    mutationFn: async () => {
      const payload = buildDestinationPayload(destForm);
      return editingId ? (await apiClient.patch<DestRow>(ENDPOINTS.ADMIN.DESTINATION_DETAIL(editingId), payload)).data : (await apiClient.post<DestRow>(ENDPOINTS.ADMIN.DESTINATIONS, { ...payload, publishImmediately: true })).data;
    },
    onSuccess: async (saved) => {
      setEditingId(saved.id);
      try { if (destinationFiles.length) await uploadDestinationOwnerFiles(queryClient, 'destination', saved.id, destinationFiles, setUploadState); } catch (err) { queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] }); pushToast({ variant: 'error', message: `Destination saved, but media upload failed: ${getErrorMessage(err)}` }); return; }
      setDialogMode('none'); setEditingId(null); setDestinationFiles([]); queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] }); pushToast({ variant: 'success', message: `Destination ${saved.name} saved.` });
    },
  });
  const savePackageMutation = useToastMutation({
    mutationFn: async () => {
      const payload = buildPackagePayload(pkgForm, destinations[0]?.id);
      return editingId ? (await apiClient.patch<PackageRow>(ENDPOINTS.ADMIN.PACKAGE_DETAIL(editingId), payload)).data : (await apiClient.post<PackageRow>(ENDPOINTS.ADMIN.PACKAGES, payload)).data;
    },
    onSuccess: async (saved) => {
      setEditingId(saved.id);
      try { if (packageFiles.length) await uploadDestinationOwnerFiles(queryClient, 'tour_package', saved.id, packageFiles, setUploadState); } catch (err) { queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] }); pushToast({ variant: 'error', message: `Package saved, but media upload failed: ${getErrorMessage(err)}` }); return; }
      setDialogMode('none'); setEditingId(null); setPackageFiles([]); queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] }); pushToast({ variant: 'success', message: `Package ${saved.title} saved as draft. Publish it after review.` });
    },
  });
  const saveSessionMutation = useToastMutation({
    mutationFn: async () => {
      const payload = buildSessionPayload(sesForm, packages, branches[0]?.id);
      return editingSessionId ? apiClient.patch(ENDPOINTS.ADMIN.SESSION_DETAIL(editingSessionId), payload) : apiClient.post(ENDPOINTS.ADMIN.SESSIONS, payload);
    },
    invalidateKeys: [['admin', 'sessions']],
    successMessage: () => (editingSessionId ? 'Session updated.' : 'Live tour session scheduled.'),
    onSuccess: () => { setDialogMode('none'); setEditingSessionId(null); },
  });
  const reviewChangeReqMutation = useToastMutation({
    mutationFn: (input: { id: string; decision: 'approved' | 'rejected'; reviewNotes?: string }) => apiClient.patch(ENDPOINTS.ADMIN.DESTINATION_REQUEST_REVIEW(input.id), { decision: input.decision, reviewNotes: input.reviewNotes }),
    invalidateKeys: [['admin', 'destination-requests']],
    successMessage: 'Destination change request reviewed.',
  });
  const deleteMutation = useToastMutation({
    mutationFn: async (t: NonNullable<typeof deleteTarget>) => {
      if (t.kind === 'destination') await apiClient.delete(ENDPOINTS.ADMIN.DESTINATION_DETAIL(t.id));
      if (t.kind === 'package') await apiClient.delete(ENDPOINTS.ADMIN.PACKAGE_DETAIL(t.id));
      if (t.kind === 'session') await apiClient.delete(ENDPOINTS.ADMIN.SESSION_DETAIL(t.id));
    },
    invalidateKeys: [['admin']],
    successMessage: 'Record removed successfully.',
    onSuccess: () => setDeleteTarget(null),
  });
  const statusMutation = useToastMutation({
    mutationFn: (i: { kind: 'destination' | 'package'; id: string; status: string }) => apiClient.patch(i.kind === 'destination' ? ENDPOINTS.ADMIN.DESTINATION_STATUS(i.id) : ENDPOINTS.ADMIN.PACKAGE_STATUS(i.id), { status: i.status }),
    invalidateKeys: [['admin']],
    successMessage: 'Status updated.',
  });
  const cancelSessionMutation = useToastMutation({
    mutationFn: (id: string) => apiClient.post(ENDPOINTS.ADMIN.SESSION_CANCEL(id), {}),
    invalidateKeys: [['admin', 'sessions']],
    successMessage: 'Session cancelled.',
  });

  const openDestinationEditor = (row: DestRow) => {
    const cats = (row.categories ?? []).map((c) => (c === 'three_sixty' ? '360' : c === 'two_d_normal' ? '2d_normal' : c)).filter((c) => ['2d_normal', '360', 'vr_webxr', 'historical_interactive'].includes(c));
    setEditingId(row.id);
    setDestForm({ name: row.name, countryId: row.countryId ?? row.country?.id ?? '', stateId: row.stateId ?? row.state?.id ?? '', cityId: row.cityId ?? row.city?.id ?? '', timezone: row.timezone, summary: row.summary ?? '', latitude: row.latitude == null ? '' : String(row.latitude), longitude: row.longitude == null ? '' : String(row.longitude), categories: cats.length ? cats : ['2d_normal'], history: (row.historyTimeline ?? []).map((i) => `${i.year} | ${i.event}`).join('\n'), attractions: (row.attractions ?? []).join('\n') });
    setDestinationFiles([]); setDialogMode('destination');
  };
  const openPackageEditor = (row: PackageRow) => {
    setEditingId(row.id);
    setPkgForm({ destinationId: row.destinationId, title: row.title, experienceType: row.experienceType, deliveryMode: row.deliveryMode, bookingModes: row.bookingModes ?? [], basePriceMinor: row.basePriceMinor, baseCurrency: row.baseCurrency, duration: String(row.durationMinutes), minParticipants: row.minParticipants == null ? '' : String(row.minParticipants), maxParticipants: row.maxParticipants == null ? '' : String(row.maxParticipants), pricingModel: row.pricingModel ?? 'per_person', regionalPrices: Array.isArray(row.regionalPrices) && row.regionalPrices.length ? JSON.stringify(row.regionalPrices, null, 2) : '', languages: (row.supportedLanguages ?? []).join(', '), inclusions: (row.inclusions ?? []).join('\n'), exclusions: (row.exclusions ?? []).join('\n'), cancelHours: row.cancellationPolicy?.freeCancelHoursBefore == null ? '' : String(row.cancellationPolicy.freeCancelHoursBefore), cancelNote: row.cancellationPolicy?.note ?? '' });
    setPackageFiles([]); setDialogMode('package');
  };
  const openRemoteDetail = async (endpoint: string, fallback: Record<string, unknown>) => {
    try { setInspectRow((await apiClient.get<Record<string, unknown>>(endpoint)).data); } catch (err) { setInspectRow(fallback); pushToast({ variant: 'error', message: getErrorMessage(err) }); }
  };

  const filteredDests = useFilteredRows({
    rows: destinations, searchQuery, dateRange, getDate: (d) => d.createdAtUtc,
    getSearchValues: (d) => [d.name, d.slug], predicate: (d) => statusFilter === 'all' || d.approvalStatus === statusFilter,
  }, [statusFilter]);
  const filteredPackages = useFilteredRows({
    rows: packages, searchQuery, getSearchValues: (p) => [p.title, p.destination?.name],
    predicate: (p) => statusFilter === 'all' || p.approvalStatus === statusFilter,
  }, [statusFilter]);
  const filteredSessions = useFilteredRows({
    rows: sessions, searchQuery, dateRange, getDate: (s) => s.startAtUtc,
    getSearchValues: (s) => [s.tourPackage?.title, s.branch?.name, s.branch?.branchCode, s.guide?.fullName],
    predicate: (s) => statusFilter === 'all' || s.status === statusFilter,
  }, [statusFilter]);
  const filteredRequests = useFilteredRows({
    rows: changeRequests, searchQuery, dateRange, getDate: (r) => r.createdAtUtc,
    getSearchValues: (r) => [r.destination?.name, r.branch?.name, r.branch?.branchCode],
    predicate: (r) => statusFilter === 'all' || r.status === statusFilter,
  }, [statusFilter]);
  const totalItems = activeTab === 'packages' ? filteredPackages.length : activeTab === 'sessions' ? filteredSessions.length : activeTab === 'change_requests' ? filteredRequests.length : filteredDests.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">Destinations &amp; Tours</h1>
          <p className="text-xs text-text-muted">Manage destinations, tour packages, and bookable sessions across all regions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <AppButton variant="secondary" onClick={() => { setEditingSessionId(null); setSesForm(createInitialSessionForm(packages[0]?.id ?? '', branches[0]?.id ?? '')); setDialogMode('session'); }}>Add session slot</AppButton>
          <AppButton variant="secondary" onClick={() => { setEditingId(null); setPkgForm(createEmptyPackageForm(destinations[0]?.id ?? '')); setPackageFiles([]); setDialogMode('package'); }}>Add package</AppButton>
          <AppButton icon="plus" onClick={() => { setEditingId(null); setDestForm(EMPTY_DEST_FORM); setDestinationFiles([]); setDialogMode('destination'); }}>New Destination</AppButton>
        </div>
      </div>

      <DataTableCard
        title="Destinations & operations" subtitle="Manage published and draft records across all regions. Media uploads are part of each destination or package form."
        headerAction={<Link href="/admin/site-settings" className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-text-secondary transition hover:border-primary hover:text-primary"><AppIcon name="layers" size={14} /><span>Homepage Section Settings</span></Link>}
        tabs={[{ key: 'destinations', label: 'Destinations', badgeCount: destinations.length }, { key: 'packages', label: 'Packages', badgeCount: packages.length }, { key: 'sessions', label: 'Schedule slots', badgeCount: sessions.length }, { key: 'change_requests', label: 'Requests', badgeCount: changeRequests.filter((c) => c.status === 'pending').length }]}
        activeTab={activeTab} onTabChange={setActiveTab} searchPlaceholder={`Search ${activeTab === 'packages' ? 'package' : activeTab === 'sessions' ? 'session' : 'destination'}...`} searchValue={searchQuery} onSearchChange={setSearchQuery}
        filterConfigs={[{ key: 'status', ariaLabel: 'Filter by status', value: statusFilter, onChange: setStatusFilter, options: [{ value: 'all', label: 'All statuses' }, { value: 'draft', label: 'Draft' }, { value: 'pending_approval', label: 'Pending review' }, { value: 'approved', label: 'Approved' }, { value: 'published', label: 'Published' }, { value: 'rejected', label: 'Rejected' }] }]}
        dateRange={activeTab === 'packages' ? undefined : dateRange} onDateRangeChange={activeTab === 'packages' ? undefined : setDateRange}
        onReset={() => { setActiveTab('destinations'); resetFilters(); }} isLoading={isLoading} errorMessage={error ? getErrorMessage(error) : null} onRetry={() => { void refetch(); }} totalItems={totalItems} page={page} pageSize={pageSize} onPageChange={setPage} onPageSizeChange={setPageSize}
      >
        {activeTab === 'packages' ? <PackagesTabTable rows={filteredPackages} page={page} pageSize={pageSize} onInspect={openRemoteDetail} onEdit={openPackageEditor} onToggleStatus={(id, status) => statusMutation.mutate({ kind: 'package', id, status })} onDelete={(id, label) => setDeleteTarget({ kind: 'package', id, label })} />
          : activeTab === 'sessions' ? <SessionsTabTable rows={filteredSessions} page={page} pageSize={pageSize} onInspect={openRemoteDetail} onEdit={(s) => { setEditingSessionId(s.id); setSesForm({ packageId: s.tourPackage?.id ?? '', branchId: s.branchId ?? '', guideId: s.guideId ?? '', capacity: String(s.capacityTotal), startLocalIso: toLocalDateTimeInput(new Date(s.startAtUtc)) }); setDialogMode('session'); }} onCancel={(id) => cancelSessionMutation.mutate(id)} onDelete={(id, label) => setDeleteTarget({ kind: 'session', id, label })} />
          : activeTab === 'change_requests' ? <ChangeRequestsTabTable rows={filteredRequests} page={page} pageSize={pageSize} onReview={(id, label, decision) => setReviewTarget({ id, label, decision })} />
          : <DestinationsTabTable rows={filteredDests} page={page} pageSize={pageSize} onInspect={openRemoteDetail} onEdit={openDestinationEditor} onToggleStatus={(id, status) => statusMutation.mutate({ kind: 'destination', id, status })} onDelete={(id, label) => setDeleteTarget({ kind: 'destination', id, label })} onCreatePackage={(destId) => { setEditingId(null); setPkgForm(createEmptyPackageForm(destId)); setPackageFiles([]); setDialogMode('package'); }} />}
      </DataTableCard>

      <DestinationFormDialog open={dialogMode === 'destination'} editingId={editingId} form={destForm} geoNodes={geoNodes} savedMedia={destinations.find((i) => i.id === editingId)?.media} files={destinationFiles} uploadState={uploadState} isSaving={saveDestinationMutation.isPending} onClose={() => setDialogMode('none')} onChange={setDestForm} onFilesChange={setDestinationFiles} onSave={() => saveDestinationMutation.mutate()} />
      <PackageFormDialog open={dialogMode === 'package'} editingId={editingId} form={pkgForm} destinations={destinations} savedMedia={packages.find((i) => i.id === editingId)?.media} files={packageFiles} uploadState={uploadState} isSaving={savePackageMutation.isPending} onClose={() => setDialogMode('none')} onChange={setPkgForm} onFilesChange={setPackageFiles} onSave={() => savePackageMutation.mutate()} />
      <SessionFormDialog open={dialogMode === 'session'} editingSessionId={editingSessionId} form={sesForm} packages={packages} branches={branches} guides={guides} isSaving={saveSessionMutation.isPending} onClose={() => setDialogMode('none')} onChange={setSesForm} onSave={() => saveSessionMutation.mutate()} />

      <InspectRecordDialog item={inspectRow} onClose={() => setInspectRow(null)} title={() => 'Catalog Item Detail'} fields={(rec) => Object.entries(rec).slice(0, 8).map(([k, v]) => ({ label: k, value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? '—') }))} />
      <ConfirmDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Archive this record?" description={`This will remove or archive “${deleteTarget?.label ?? 'this record'}”. Related bookings and live operations are protected by the server.`} confirmLabel="Archive" variant="danger" isPending={deleteMutation.isPending} onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget); }} />
      <ConfirmDialog open={Boolean(reviewTarget)} onClose={() => setReviewTarget(null)} title={reviewTarget?.decision === 'approved' ? 'Approve change request?' : 'Reject change request?'} description={`Review the proposed changes for “${reviewTarget?.label ?? 'this destination'}” before continuing.`} confirmLabel={reviewTarget?.decision === 'approved' ? 'Approve' : 'Reject'} variant={reviewTarget?.decision === 'approved' ? 'primary' : 'danger'} requireNote={reviewTarget?.decision === 'rejected'} noteLabel="Review notes" notePlaceholder="Explain why this request is being rejected..." isPending={reviewChangeReqMutation.isPending} onConfirm={(note) => { if (reviewTarget) reviewChangeReqMutation.mutate({ ...reviewTarget, reviewNotes: note }); setReviewTarget(null); }} />
    </div>
  );
}
