'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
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
import { uploadMediaFile } from '@/lib/mediaUpload';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

import { ChangeRequestRow, DestRow, GeoNode, MediaRow, MediaUploadField, PackageRow, SessionRow, toLocalDateTimeInput } from '@/features/admin/destinations/destinations.shared';

function AdminDestinationsContent() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();

  const [activeTab, setActiveTab] = useState('destinations');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<DateRangeValue>({ from: '', to: '' });

  useEffect(() => {
    const requestedTab = searchParams.get('tab') ?? 'destinations';
    setActiveTab(['destinations', 'packages', 'sessions', 'change_requests'].includes(requestedTab) ? requestedTab : 'destinations');
    setPage(1);
  }, [searchParams]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [dialogMode, setDialogMode] = useState<
    'none' | 'destination' | 'package' | 'session'
  >('none');
  const [inspectRow, setInspectRow] = useState<Record<string, unknown> | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'destination' | 'package' | 'session'; id: string; label: string } | null>(null);
  const [reviewTarget, setReviewTarget] = useState<{ id: string; label: string; decision: 'approved' | 'rejected' } | null>(null);

  // Create Destination
  const [destName, setDestName] = useState('');
  const [countryId, setCountryId] = useState('');
  const [stateId, setStateId] = useState('');
  const [cityId, setCityId] = useState('');
  const [destTimezone, setDestTimezone] = useState('Asia/Kolkata');
  const [destSummary, setDestSummary] = useState('');
  const [destLatitude, setDestLatitude] = useState('');
  const [destLongitude, setDestLongitude] = useState('');
  const [destCategories, setDestCategories] = useState<string[]>(['2d_normal']);
  const [destHistory, setDestHistory] = useState('');
  const [destAttractions, setDestAttractions] = useState('');
  const [destinationFiles, setDestinationFiles] = useState<File[]>([]);

  // Create Package
  const [pkgDestId, setPkgDestId] = useState('');
  const [pkgTitle, setPkgTitle] = useState('');
  const [pkgExpType, setPkgExpType] = useState('360');
  const [pkgDeliveryMode, setPkgDeliveryMode] = useState('live');
  const [pkgBookingModes, setPkgBookingModes] = useState<string[]>([]);
  const [pkgPriceMinor, setPkgPriceMinor] = useState(0);
  const [pkgCurrency, setPkgCurrency] = useState('INR');
  const [pkgDuration, setPkgDuration] = useState('');
  const [pkgMinParticipants, setPkgMinParticipants] = useState('');
  const [pkgMaxParticipants, setPkgMaxParticipants] = useState('');
  const [pkgPricingModel, setPkgPricingModel] = useState('per_person');
  const [pkgRegionalPrices, setPkgRegionalPrices] = useState('');
  const [pkgLanguages, setPkgLanguages] = useState('');
  const [pkgInclusions, setPkgInclusions] = useState('');
  const [pkgExclusions, setPkgExclusions] = useState('');
  const [pkgCancelHours, setPkgCancelHours] = useState('');
  const [pkgCancelNote, setPkgCancelNote] = useState('');
  const [packageFiles, setPackageFiles] = useState<File[]>([]);

  // Create Session
  const [sesPkgId, setSesPkgId] = useState('');
  const [sesBranchId, setSesBranchId] = useState('');
  const [sesGuideId, setSesGuideId] = useState('');
  const [sesCapacity, setSesCapacity] = useState('');
  const [sesStartIso, setSesStartIso] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 86400_000)));
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);

  const [statusFilter, setStatusFilter] = useState('all');
  const [mediaUploadState, setMediaUploadState] = useState<{ current: number; total: number } | null>(null);

  const { data: destinations = [], isLoading: loadingDests } = useQuery({
    queryKey: ['admin', 'destinations'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<DestRow[]>(ENDPOINTS.ADMIN.DESTINATIONS)).data,
  });

  const { data: packages = [], isLoading: loadingPkgs } = useQuery({
    queryKey: ['admin', 'packages'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<PackageRow[]>(ENDPOINTS.ADMIN.PACKAGES)).data,
  });

  const { data: sessions = [], isLoading: loadingSessions } = useQuery({
    queryKey: ['admin', 'sessions'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<SessionRow[]>(ENDPOINTS.ADMIN.SESSIONS)).data,
  });

  const { data: changeRequests = [] } = useQuery({
    queryKey: ['admin', 'destination-requests'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<ChangeRequestRow[]>(ENDPOINTS.ADMIN.DESTINATION_REQUESTS)).data,
  });

  const { data: geoNodes = [] } = useQuery({
    queryKey: ['geo', 'hierarchy'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<GeoNode[]>(ENDPOINTS.GEO.HIERARCHY)).data,
  });

  const { data: branches = [] } = useQuery({
    queryKey: ['admin', 'branches'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; name: string; branchCode: string; cityId?: string; city?: { id: string; name: string } }>>(ENDPOINTS.ADMIN.BRANCHES))
        .data,
  });

  const { data: guides = [] } = useQuery({
    queryKey: ['admin', 'guides'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<Array<{ id: string; fullName: string; verificationStatus: string }>>(ENDPOINTS.ADMIN.GUIDES))
        .data,
  });

  const countries = geoNodes.filter((node) => node.nodeType === 'country');
  const states = geoNodes.filter((node) => node.nodeType === 'state' && node.parentId === countryId);
  const cities = geoNodes.filter((node) => node.nodeType === 'city' && node.parentId === stateId);

  const uploadOwnerFiles = async (ownerType: 'destination' | 'tour_package', ownerId: string, files: File[]) => {
    setMediaUploadState({ current: 0, total: files.length });
    try {
      for (const [index, file] of files.entries()) {
        const isVideo = file.type.startsWith('video/') || /\.mp4$/i.test(file.name);
        await uploadMediaFile({
          file,
          ownerType,
          ownerId,
          assetType: isVideo ? 'video_360' : 'image',
          stereoLayout: 'mono',
        });
        setMediaUploadState({ current: index + 1, total: files.length });
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'media'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] });
    } finally {
      setMediaUploadState(null);
    }
  };

  const saveSessionMutation = useMutation({
    mutationFn: async () => {
      const pkg = packages.find((p) => p.id === sesPkgId) ?? packages[0];
      const start = new Date(sesStartIso);
      const payload = { tourPackageId: pkg?.id, destinationId: pkg?.destinationId, branchId: sesBranchId || branches[0]?.id, guideId: sesGuideId || null, startAtUtc: start.toISOString(), endAtUtc: new Date(start.getTime() + (pkg?.durationMinutes ?? 60) * 60_000).toISOString(), capacityTotal: Number(sesCapacity) };
      if (editingSessionId) return apiClient.patch(ENDPOINTS.ADMIN.SESSION_DETAIL(editingSessionId), payload);
      return apiClient.post(ENDPOINTS.ADMIN.SESSIONS, payload);
    },
    onSuccess: () => { setDialogMode('none'); setEditingSessionId(null); queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] }); pushToast({ variant: 'success', message: editingSessionId ? 'Session updated.' : 'Live tour session scheduled.' }); },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const reviewChangeReqMutation = useMutation({
    mutationFn: async (input: { id: string; decision: 'approved' | 'rejected'; reviewNotes?: string }) => {
      await apiClient.patch(ENDPOINTS.ADMIN.DESTINATION_REQUEST_REVIEW(input.id), {
        decision: input.decision,
        reviewNotes: input.reviewNotes,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'destination-requests'] });
      pushToast({ variant: 'success', message: 'Destination change request reviewed.' });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const openDestinationEditor = (row: DestRow) => {
    setEditingId(row.id);
    setDestName(row.name);
    setCountryId(row.countryId ?? row.country?.id ?? '');
    setStateId(row.stateId ?? row.state?.id ?? '');
    setCityId(row.cityId ?? row.city?.id ?? '');
    setDestTimezone(row.timezone);
    setDestSummary(row.summary ?? '');
    setDestLatitude(row.latitude == null ? '' : String(row.latitude));
    setDestLongitude(row.longitude == null ? '' : String(row.longitude));
    const supportedCategories = (row.categories ?? []).map((category) => {
      if (category === 'three_sixty') return '360';
      if (category === 'two_d_normal') return '2d_normal';
      return category;
    }).filter((category) => ['2d_normal', '360', 'vr_webxr', 'historical_interactive'].includes(category));
    setDestCategories(supportedCategories.length ? supportedCategories : ['2d_normal']);
    setDestHistory((row.historyTimeline ?? []).map((item) => `${item.year} | ${item.event}`).join('\n'));
    setDestAttractions((row.attractions ?? []).join('\n'));
    setDestinationFiles([]);
    setDialogMode('destination');
  };

  const openPackageEditor = (row: PackageRow) => {
    setEditingId(row.id);
    setPkgDestId(row.destinationId);
    setPkgTitle(row.title);
    setPkgExpType(row.experienceType);
    setPkgDeliveryMode(row.deliveryMode);
    setPkgBookingModes(row.bookingModes ?? []);
    setPkgPriceMinor(row.basePriceMinor);
    setPkgCurrency(row.baseCurrency);
    setPkgDuration(String(row.durationMinutes));
    setPkgMinParticipants(row.minParticipants == null ? '' : String(row.minParticipants));
    setPkgMaxParticipants(row.maxParticipants == null ? '' : String(row.maxParticipants));
    setPkgPricingModel(row.pricingModel ?? 'per_person');
    setPkgRegionalPrices(Array.isArray(row.regionalPrices) && row.regionalPrices.length ? JSON.stringify(row.regionalPrices, null, 2) : '');
    setPkgLanguages((row.supportedLanguages ?? []).join(', '));
    setPkgInclusions((row.inclusions ?? []).join('\n'));
    setPkgExclusions((row.exclusions ?? []).join('\n'));
    setPkgCancelHours(row.cancellationPolicy?.freeCancelHoursBefore == null ? '' : String(row.cancellationPolicy.freeCancelHoursBefore));
    setPkgCancelNote(row.cancellationPolicy?.note ?? '');
    setPackageFiles([]);
    setDialogMode('package');
  };

  const openNewPackageEditor = (destinationId = destinations[0]?.id ?? '') => {
    setEditingId(null);
    setPkgDestId(destinationId);
    setPkgTitle('');
    setPkgExpType('360');
    setPkgDeliveryMode('live');
    setPkgBookingModes([]);
    setPkgPriceMinor(0);
    setPkgCurrency('INR');
    setPkgDuration('');
    setPkgMinParticipants('');
    setPkgMaxParticipants('');
    setPkgPricingModel('per_person');
    setPkgRegionalPrices('');
    setPkgLanguages('');
    setPkgInclusions('');
    setPkgExclusions('');
    setPkgCancelHours('');
    setPkgCancelNote('');
    setPackageFiles([]);
    setDialogMode('package');
  };

  const openRemoteDetail = async (endpoint: string, fallback: Record<string, unknown>) => {
    try {
      const response = await apiClient.get<Record<string, unknown>>(endpoint);
      setInspectRow(response.data);
    } catch (error) {
      setInspectRow(fallback);
      pushToast({ variant: 'error', message: getErrorMessage(error) });
    }
  };

  const saveDestinationMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: destName.trim(), countryId, stateId, cityId, timezone: destTimezone.trim(),
        categories: destCategories, summary: destSummary.trim(),
        latitude: destLatitude ? Number(destLatitude) : undefined,
        longitude: destLongitude ? Number(destLongitude) : undefined,
        historyTimeline: destHistory.split('\n').map((line) => line.trim()).filter(Boolean).map((line) => {
          const [year, ...eventParts] = line.split('|');
          return { year: year.trim(), event: eventParts.join('|').trim() };
        }).filter((item) => item.year && item.event),
        attractions: destAttractions.split('\n').map((item) => item.trim()).filter(Boolean),
      };
      if (editingId) return (await apiClient.patch<DestRow>(ENDPOINTS.ADMIN.DESTINATION_DETAIL(editingId), payload)).data;
      return (await apiClient.post<DestRow>(ENDPOINTS.ADMIN.DESTINATIONS, { ...payload, publishImmediately: true })).data;
    },
    onSuccess: async (saved) => {
      setEditingId(saved.id);
      try {
        if (destinationFiles.length) await uploadOwnerFiles('destination', saved.id, destinationFiles);
      } catch (err) {
        queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] });
        pushToast({ variant: 'error', message: `Destination saved, but media upload failed: ${getErrorMessage(err)}` });
        return;
      }
      setDialogMode('none'); setEditingId(null); setDestinationFiles([]);
      queryClient.invalidateQueries({ queryKey: ['admin', 'destinations'] });
      pushToast({ variant: 'success', message: `Destination ${saved.name} saved.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const savePackageMutation = useMutation({
    mutationFn: async () => {
      const regionalPrices = pkgRegionalPrices.trim() ? JSON.parse(pkgRegionalPrices) as unknown : [];
      if (!Array.isArray(regionalPrices)) throw new Error('Regional price overrides must be a JSON array.');
      const payload = {
        destinationId: pkgDestId || destinations[0]?.id,
        title: pkgTitle.trim(), experienceType: pkgExpType, deliveryMode: pkgDeliveryMode,
        bookingModes: pkgBookingModes, durationMinutes: Number(pkgDuration),
        minParticipants: Number(pkgMinParticipants),
        maxParticipants: Number(pkgMaxParticipants),
        basePriceMinor: pkgPriceMinor, baseCurrency: pkgCurrency,
        pricingModel: pkgPricingModel,
        regionalPrices,
        supportedLanguages: pkgLanguages.split(',').map((language) => language.trim()).filter(Boolean),
        inclusions: pkgInclusions.split('\n').map((item) => item.trim()).filter(Boolean),
        exclusions: pkgExclusions.split('\n').map((item) => item.trim()).filter(Boolean),
        cancellationPolicy: pkgCancelNote.trim() || pkgCancelHours ? { note: pkgCancelNote.trim() || undefined, freeCancelHoursBefore: pkgCancelHours ? Number(pkgCancelHours) : undefined } : undefined,
        publishImmediately: false,
      };
      if (editingId) return (await apiClient.patch<PackageRow>(ENDPOINTS.ADMIN.PACKAGE_DETAIL(editingId), payload)).data;
      return (await apiClient.post<PackageRow>(ENDPOINTS.ADMIN.PACKAGES, payload)).data;
    },
    onSuccess: async (saved) => {
      setEditingId(saved.id);
      try {
        if (packageFiles.length) await uploadOwnerFiles('tour_package', saved.id, packageFiles);
      } catch (err) {
        queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] });
        pushToast({ variant: 'error', message: `Package saved, but media upload failed: ${getErrorMessage(err)}` });
        return;
      }
      setDialogMode('none'); setEditingId(null); setPackageFiles([]);
      queryClient.invalidateQueries({ queryKey: ['admin', 'packages'] });
      pushToast({ variant: 'success', message: `Package ${saved.title} saved as draft. Publish it after review.` });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (target: NonNullable<typeof deleteTarget>) => {
      if (target.kind === 'destination') await apiClient.delete(ENDPOINTS.ADMIN.DESTINATION_DETAIL(target.id));
      if (target.kind === 'package') await apiClient.delete(ENDPOINTS.ADMIN.PACKAGE_DETAIL(target.id));
      if (target.kind === 'session') await apiClient.delete(ENDPOINTS.ADMIN.SESSION_DETAIL(target.id));
    },
    onSuccess: () => { setDeleteTarget(null); queryClient.invalidateQueries({ queryKey: ['admin'] }); pushToast({ variant: 'success', message: 'Record removed successfully.' }); },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const statusMutation = useMutation({
    mutationFn: async (input: { kind: 'destination' | 'package'; id: string; status: string }) => {
      const endpoint = input.kind === 'destination' ? ENDPOINTS.ADMIN.DESTINATION_STATUS(input.id) : ENDPOINTS.ADMIN.PACKAGE_STATUS(input.id);
      await apiClient.patch(endpoint, { status: input.status });
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['admin'] }); pushToast({ variant: 'success', message: 'Status updated.' }); },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filteredDests = useMemo(() => {
    return destinations.filter((d) => {
      const iso = String(d.createdAtUtc ?? '').slice(0, 10);
      if (dateRange.from && iso && iso < dateRange.from) return false;
      if (dateRange.to && iso && iso > dateRange.to) return false;
      if (statusFilter !== 'all' && d.approvalStatus !== statusFilter) return false;
      const q = searchQuery.trim().toLowerCase();
      return !q || d.name.toLowerCase().includes(q) || d.slug.toLowerCase().includes(q);
    });
  }, [destinations, dateRange, searchQuery, statusFilter]);

  const filteredPackages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packages.filter((p) => (statusFilter === 'all' || p.approvalStatus === statusFilter) && (!q || p.title.toLowerCase().includes(q) || p.destination?.name.toLowerCase().includes(q)));
  }, [packages, searchQuery, statusFilter]);

  const totalItems =
    activeTab === 'packages'
      ? filteredPackages.length
      : activeTab === 'sessions'
        ? sessions.length
      : activeTab === 'change_requests'
          ? changeRequests.length
          : filteredDests.length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-text-primary sm:text-xl">Destinations &amp; Tours</h1>
          <p className="text-xs text-text-muted">Manage destinations, tour packages, and bookable sessions across all regions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setEditingSessionId(null); setSesPkgId(packages[0]?.id ?? ''); setSesBranchId(branches[0]?.id ?? ''); setSesCapacity(''); setDialogMode('session'); }}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            Add session slot
          </button>
          <button
            type="button"
            onClick={() => openNewPackageEditor()}
            className="rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-primary hover:bg-elevated"
          >
            Add package
          </button>
          <button
            type="button"
            onClick={() => {
              setCountryId(''); setStateId(''); setCityId('');
              setEditingId(null); setDestinationFiles([]); setDestName(''); setDestSummary('');
              setDestHistory(''); setDestAttractions(''); setDestTimezone('UTC');
              setDestCategories(['2d_normal']);
              setDestLatitude(''); setDestLongitude(''); setDialogMode('destination');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            <AppIcon name="plus" size={14} />
            <span>New Destination</span>
          </button>
        </div>
      </div>

      <DataTableCard
        title="Destinations &amp; operations"
        subtitle="Manage published and draft records across all regions. Media uploads are part of each destination or package form."
        headerAction={
          <Link
            href="/admin/site-settings"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-text-secondary transition hover:border-primary hover:text-primary"
          >
            <AppIcon name="layers" size={14} />
            <span>Homepage Section Settings</span>
          </Link>
        }
        tabs={[
          { key: 'destinations', label: 'Destinations', badgeCount: destinations.length },
          { key: 'packages', label: 'Packages', badgeCount: packages.length },
          { key: 'sessions', label: 'Schedule slots', badgeCount: sessions.length },
          { key: 'change_requests', label: 'Requests', badgeCount: changeRequests.filter((c) => c.status === 'pending').length },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder={`Search ${activeTab === 'packages' ? 'package' : activeTab === 'sessions' ? 'session' : 'destination'}...`}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        filters={
          <select
            value={statusFilter}
            onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-xs text-text-secondary shadow-sm"
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_approval">Pending review</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="rejected">Rejected</option>
          </select>
        }
        dateRange={activeTab === 'destinations' ? dateRange : undefined}
        onDateRangeChange={activeTab === 'destinations' ? setDateRange : undefined}
        onReset={() => {
          setActiveTab('destinations');
          setSearchQuery('');
          setDateRange({ from: '', to: '' });
          setStatusFilter('all');
          setPage(1);
        }}
        isLoading={loadingDests || loadingPkgs || loadingSessions}
        totalItems={totalItems}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        {activeTab === 'packages' ? (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Media</th>
                <th className="px-4 py-3">Package Title</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3">Base Price</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredPackages, page, pageSize).map((p) => (
                <tr key={p.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">{p.media?.[0]?.cdnUrl ? <img src={p.media[0].cdnUrl} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="text-[10px] text-text-muted">No media</span>}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{p.title}<p className="mt-0.5 text-[10px] font-normal text-text-muted">{p.durationMinutes} min Â· {p.minParticipants ?? 1}â€“{p.maxParticipants ?? 'â€”'} guests</p></td>
                  <td className="px-4 py-3 text-text-secondary">{p.destination?.name ?? 'â€”'}</td>
                  <td className="px-4 py-3 uppercase text-text-secondary">{p.experienceType}</td>
                  <td className="px-4 py-3 tabular-nums text-text-primary">
                    {formatPrice(p.basePriceMinor, p.baseCurrency as any)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Package', icon: 'eye', onClick: () => void openRemoteDetail(ENDPOINTS.ADMIN.PACKAGE_DETAIL(p.id), p as unknown as Record<string, unknown>) },
                        { label: 'Edit Package', icon: 'edit', onClick: () => openPackageEditor(p) },
                        { label: p.approvalStatus === 'published' ? 'Move to Draft' : 'Publish Package', icon: 'check', variant: 'success', onClick: () => statusMutation.mutate({ kind: 'package', id: p.id, status: p.approvalStatus === 'published' ? 'draft' : 'published' }) },
                        { label: 'Delete Package', icon: 'trash', variant: 'danger', onClick: () => setDeleteTarget({ kind: 'package', id: p.id, label: p.title }) },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : activeTab === 'sessions' ? (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Tour Package</th>
                <th className="px-4 py-3">Branch &amp; Guide</th>
                <th className="px-4 py-3">Start UTC</th>
                <th className="px-4 py-3">Capacity</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(sessions, page, pageSize).map((s) => (
                <tr key={s.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {s.tourPackage?.title ?? 'Session'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {s.branch?.branchCode ?? 'â€”'} Â· {s.guide?.fullName ?? 'Unassigned'}
                  </td>
                  <td className="px-4 py-3 font-mono text-text-muted">
                    {new Date(s.startAtUtc).toISOString().slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-text-secondary">
                    {s.capacityBooked} / {s.capacityTotal}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={s.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu actions={[
                      { label: 'Inspect Session', icon: 'eye', onClick: () => void openRemoteDetail(ENDPOINTS.ADMIN.SESSION_DETAIL(s.id), s as unknown as Record<string, unknown>) },
                        { label: 'Edit Session', icon: 'edit', onClick: () => { setEditingSessionId(s.id); setSesPkgId(s.tourPackage?.id ?? ''); setSesBranchId(s.branchId ?? ''); setSesGuideId(s.guideId ?? ''); setSesCapacity(String(s.capacityTotal)); setSesStartIso(toLocalDateTimeInput(new Date(s.startAtUtc))); setDialogMode('session'); } },
                      { label: 'Cancel Session', icon: 'xCircle', variant: 'danger', hidden: s.status === 'cancelled', onClick: () => apiClient.post(ENDPOINTS.ADMIN.SESSION_CANCEL(s.id), {}).then(() => { queryClient.invalidateQueries({ queryKey: ['admin', 'sessions'] }); pushToast({ variant: 'success', message: 'Session cancelled.' }); }).catch((err) => pushToast({ variant: 'error', message: getErrorMessage(err) })) },
                      { label: 'Delete Session', icon: 'trash', variant: 'danger', onClick: () => setDeleteTarget({ kind: 'session', id: s.id, label: s.tourPackage?.title ?? 'Session' }) },
                    ]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : activeTab === 'change_requests' ? (
          <table className="w-full min-w-[640px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Media</th>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Branch</th>
                <th className="px-4 py-3">Proposed Patch</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(changeRequests, page, pageSize).map((cr) => (
                <tr key={cr.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3 font-semibold text-text-primary">
                    {cr.destination?.name ?? 'â€”'}
                  </td>
                  <td className="px-4 py-3 text-text-secondary">
                    {cr.branch?.name ?? 'â€”'} ({cr.branch?.branchCode ?? 'â€”'})
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-text-muted">
                    {JSON.stringify(cr.proposedPatch)}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={cr.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        {
                          label: 'Approve Patch',
                          icon: 'check',
                          variant: 'success',
                          hidden: cr.status !== 'pending',
                            onClick: () => setReviewTarget({ id: cr.id, label: cr.destination?.name ?? 'destination request', decision: 'approved' }),
                        },
                        {
                          label: 'Reject Patch',
                          icon: 'xCircle',
                          variant: 'danger',
                          hidden: cr.status !== 'pending',
                            onClick: () => setReviewTarget({ id: cr.id, label: cr.destination?.name ?? 'destination request', decision: 'rejected' }),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[660px] text-left text-xs">
            <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
              <tr>
                <th className="px-4 py-3">Destination</th>
                <th className="px-4 py-3">Location / Slug</th>
                <th className="px-4 py-3">Origin</th>
                <th className="px-4 py-3">Timezone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginateRows(filteredDests, page, pageSize).map((row) => (
                <tr key={row.id} className="hover:bg-elevated/40">
                  <td className="px-4 py-3">{row.media?.[0]?.cdnUrl ? <img src={row.media[0].cdnUrl} alt="" className="h-10 w-14 rounded-lg object-cover" /> : <span className="text-[10px] text-text-muted">No media</span>}</td>
                  <td className="px-4 py-3 font-semibold text-text-primary">{row.name}</td>
                  <td className="px-4 py-3 text-text-secondary">
                    <p>{row.city?.name ?? 'â€”'}, {row.country?.name ?? 'â€”'}</p>
                    <p className="font-mono text-[11px] text-text-muted">{row.slug}</p>
                  </td>
                  <td className="px-4 py-3 capitalize text-text-secondary">
                    {row.ownershipOrigin.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3 font-mono text-text-secondary">{row.timezone}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.approvalStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <RowActionMenu
                      actions={[
                        { label: 'Inspect Details', icon: 'eye', onClick: () => void openRemoteDetail(ENDPOINTS.ADMIN.DESTINATION_DETAIL(row.id), row as unknown as Record<string, unknown>) },
                        { label: 'Edit Destination', icon: 'edit', onClick: () => openDestinationEditor(row) },
                        { label: row.approvalStatus === 'published' ? 'Move to Draft' : 'Publish Destination', icon: 'check', variant: 'success', onClick: () => statusMutation.mutate({ kind: 'destination', id: row.id, status: row.approvalStatus === 'published' ? 'draft' : 'published' }) },
                        { label: 'Delete Destination', icon: 'trash', variant: 'danger', onClick: () => setDeleteTarget({ kind: 'destination', id: row.id, label: row.name }) },
                        {
                          label: 'Create Tour Package',
                          icon: 'plus',
                          onClick: () => {
                            openNewPackageEditor(row.id);
                          },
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

      {/* Destination details and R2 media are managed together. */}
      <ResponsiveDialog
        open={dialogMode === 'destination'}
        onClose={() => setDialogMode('none')}
        title={editingId ? 'Edit destination' : 'Add destination'}
        size="lg"
        footer={
          <button
            type="button"
            disabled={!destName.trim() || !countryId || !stateId || !cityId || !destCategories.length || saveDestinationMutation.isPending || Boolean(mediaUploadState)}
            onClick={() => saveDestinationMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {mediaUploadState ? `Uploading ${mediaUploadState.current}/${mediaUploadState.total}â€¦` : editingId ? 'Save destination' : 'Save destination'}
          </button>
        }
      >
        <div className="grid gap-4 text-xs sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Destination Name</label>
            <input
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              placeholder="Historic temple, coastal sanctuary..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Country</label>
            <select
              value={countryId}
              onChange={(event) => {
                const country = countries.find((node) => node.id === event.target.value);
                setCountryId(event.target.value);
                setStateId('');
                setCityId('');
                setDestTimezone(country?.defaultTimezone ?? 'UTC');
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Select Country...</option>
              {countries.map((country) => <option key={country.id} value={country.id}>{country.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">State / Region</label>
            <select
              value={stateId}
              onChange={(event) => {
                const state = states.find((node) => node.id === event.target.value);
                setStateId(event.target.value);
                setCityId('');
                if (state?.defaultTimezone) setDestTimezone(state.defaultTimezone);
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              disabled={!countryId}
            >
              <option value="">Select State / Region...</option>
              {states.map((state) => <option key={state.id} value={state.id}>{state.name}</option>)}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">City</label>
            <select
              value={cityId}
              onChange={(event) => {
                const city = cities.find((node) => node.id === event.target.value);
                setCityId(event.target.value);
                if (city?.defaultTimezone) setDestTimezone(city.defaultTimezone);
              }}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              disabled={!stateId}
            >
              <option value="">Select City...</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <label className="font-semibold text-text-secondary">Timezone
            <input value={destTimezone} onChange={(event) => setDestTimezone(event.target.value)} placeholder="Area/City" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold text-text-secondary">Latitude<input type="number" step="any" value={destLatitude} onChange={(e) => setDestLatitude(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm" /></label>
            <label className="font-semibold text-text-secondary">Longitude<input type="number" step="any" value={destLongitude} onChange={(e) => setDestLongitude(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm" /></label>
          </div>
          <div className="sm:col-span-2">
            <fieldset className="rounded-lg border border-border p-3">
              <legend className="px-1 font-semibold text-text-secondary">Available experiences</legend>
              <div className="flex flex-wrap gap-4 text-xs">
                {[
                  ['2d_normal', '2D Guided'],
                  ['360', 'Live 360Â°'],
                  ['vr_webxr', 'WebXR VR'],
                  ['historical_interactive', 'Historical'],
                ].map(([value, label]) => (
                  <label key={value} className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={destCategories.includes(value)}
                      onChange={(event) => setDestCategories(event.target.checked ? [...destCategories, value] : destCategories.filter((item) => item !== value))}
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <div className="sm:col-span-2">
            <label className="font-semibold text-text-secondary">Summary</label>
            <textarea
              rows={3}
              value={destSummary}
              onChange={(e) => setDestSummary(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <label className="sm:col-span-2 font-semibold text-text-secondary">Historical timeline <span className="font-normal text-text-muted">(one entry per line: year | event)</span>
            <textarea rows={3} value={destHistory} onChange={(e) => setDestHistory(e.target.value)} placeholder="5th century BCE | Example event" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" />
          </label>
          <label className="sm:col-span-2 font-semibold text-text-secondary">Key places <span className="font-normal text-text-muted">(one per line)</span>
            <textarea rows={2} value={destAttractions} onChange={(e) => setDestAttractions(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" />
          </label>
          <div className="sm:col-span-2"><MediaUploadField assets={destinations.find((item) => item.id === editingId)?.media} files={destinationFiles} onFilesChange={setDestinationFiles} uploading={Boolean(mediaUploadState)} /></div>
        </div>
      </ResponsiveDialog>

      {/* Package details and R2 media are managed together. */}
      <ResponsiveDialog
        open={dialogMode === 'package'}
        onClose={() => setDialogMode('none')}
        title={editingId ? 'Edit tour package' : 'Add tour package'}
        size="lg"
        footer={
          <button
            type="button"
            disabled={!pkgTitle.trim() || !pkgDestId || pkgPriceMinor <= 0 || Number(pkgDuration) < 1 || Number(pkgMinParticipants) < 1 || Number(pkgMaxParticipants) < 1 || Number(pkgMinParticipants) > Number(pkgMaxParticipants) || !pkgLanguages.trim() || pkgBookingModes.length === 0 || savePackageMutation.isPending || Boolean(mediaUploadState)}
            onClick={() => savePackageMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {mediaUploadState ? `Uploading ${mediaUploadState.current}/${mediaUploadState.total}â€¦` : 'Save package as draft'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Destination</label>
            <select
              value={pkgDestId || destinations[0]?.id || ''}
              onChange={(e) => setPkgDestId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {destinations.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Package Title</label>
            <input
              value={pkgTitle}
              onChange={(e) => setPkgTitle(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="font-semibold text-text-secondary">Experience</label>
              <select
                value={pkgExpType}
                onChange={(e) => setPkgExpType(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
              >
                <option value="360">360Â° Live</option><option value="vr_webxr">WebXR VR</option><option value="2d_normal">2D Guided</option>
                <option value="historical_interactive">Historical interactive</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Delivery</label>
              <select value={pkgDeliveryMode} onChange={(e) => setPkgDeliveryMode(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"><option value="live">Live hosted</option><option value="pre_recorded">Pre-recorded</option><option value="hybrid">Hybrid</option></select>
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Price ({pkgCurrency})</label>
              <input
                type="number"
                min="0" step="0.01"
                value={pkgPriceMinor / 100}
                onChange={(e) => setPkgPriceMinor(Math.round(Number(e.target.value) * 100))}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-semibold text-text-secondary">Currency</label>
              <input
                value={pkgCurrency}
                onChange={(e) => setPkgCurrency(e.target.value.toUpperCase())}
                maxLength={3}
                className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>
          <fieldset className="rounded-lg border border-border p-3"><legend className="px-1 font-semibold text-text-secondary">Booking modes</legend><div className="flex flex-wrap gap-4 text-xs">{['public', 'private', 'family'].map((mode) => <label key={mode} className="inline-flex items-center gap-2 capitalize"><input type="checkbox" checked={pkgBookingModes.includes(mode)} onChange={(event) => setPkgBookingModes(event.target.checked ? [...pkgBookingModes, mode] : pkgBookingModes.filter((item) => item !== mode))} />{mode}</label>)}</div><p className="mt-2 text-[11px] text-text-muted">Select only modes this package can actually fulfil.</p></fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold text-text-secondary">Duration (minutes)<input type="number" min="1" required value={pkgDuration} onChange={(e) => setPkgDuration(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
            <label className="font-semibold text-text-secondary">Languages (comma separated)<input value={pkgLanguages} onChange={(e) => setPkgLanguages(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
            <label className="font-semibold text-text-secondary">Minimum guests<input type="number" min="1" required value={pkgMinParticipants} onChange={(e) => setPkgMinParticipants(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
            <label className="font-semibold text-text-secondary">Maximum guests<input type="number" min="1" required value={pkgMaxParticipants} onChange={(e) => setPkgMaxParticipants(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="font-semibold text-text-secondary">Pricing model<select value={pkgPricingModel} onChange={(e) => setPkgPricingModel(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"><option value="per_person">Per person</option><option value="per_group">Per group</option><option value="flat_fee">Flat fee</option></select></label><label className="font-semibold text-text-secondary">Regional price overrides <span className="font-normal text-text-muted">(optional JSON)</span><textarea rows={3} value={pkgRegionalPrices} onChange={(e) => setPkgRegionalPrices(e.target.value)} placeholder="Leave empty to use the base price" className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-xs font-normal" /></label></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="font-semibold text-text-secondary">Included <span className="font-normal text-text-muted">(one per line)</span><textarea rows={3} value={pkgInclusions} onChange={(e) => setPkgInclusions(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" /></label>
            <label className="font-semibold text-text-secondary">Not included <span className="font-normal text-text-muted">(one per line)</span><textarea rows={3} value={pkgExclusions} onChange={(e) => setPkgExclusions(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm font-normal" /></label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="font-semibold text-text-secondary">Free cancellation cutoff (hours, optional)<input type="number" min="0" value={pkgCancelHours} onChange={(e) => setPkgCancelHours(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label><label className="font-semibold text-text-secondary">Cancellation policy note<textarea rows={2} value={pkgCancelNote} onChange={(e) => setPkgCancelNote(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" /></label></div>
          <MediaUploadField assets={packages.find((item) => item.id === editingId)?.media} files={packageFiles} onFilesChange={setPackageFiles} uploading={Boolean(mediaUploadState)} />
        </div>
      </ResponsiveDialog>

      {/* Schedule Session */}
      <ResponsiveDialog
        open={dialogMode === 'session'}
        onClose={() => setDialogMode('none')}
        title={editingSessionId ? 'Edit Live Tour Session' : 'Schedule Live Tour Session'}
        size="md"
        footer={
          <button
            type="button"
            disabled={packages.length === 0 || branches.length === 0 || Number(sesCapacity) < 1 || saveSessionMutation.isPending}
            onClick={() => saveSessionMutation.mutate()}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {editingSessionId ? 'Save Session' : 'Schedule Session'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Tour Package</label>
            <select
              value={sesPkgId || packages[0]?.id || ''}
              onChange={(e) => setSesPkgId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Operating Branch</label>
            <select
              value={sesBranchId || branches[0]?.id || ''}
              onChange={(e) => setSesBranchId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name} ({b.branchCode})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Assigned Verified Guide</label>
            <select
              value={sesGuideId}
              onChange={(e) => setSesGuideId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="">Assign later</option>
              {guides
                .filter((g) => g.verificationStatus === 'verified')
                .map((g) => (
                  <option key={g.id} value={g.id}>{g.fullName}</option>
                ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Start Date &amp; Time (Local)</label>
            <input
              type="datetime-local"
              value={sesStartIso}
              onChange={(e) => setSesStartIso(e.target.value)}
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Guest capacity</label>
            <input type="number" min="1" required value={sesCapacity} onChange={(e) => setSesCapacity(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm" />
          </div>
          {branches.length === 0 && <p className="rounded-lg border border-warning/30 bg-warning/5 p-3 text-xs text-text-secondary">Add an operating branch before scheduling a bookable slot.</p>}
          {packages.length === 0 && <p className="rounded-lg border border-border bg-elevated/40 p-3 text-xs text-text-secondary">Create a tour package before scheduling a bookable slot.</p>}
        </div>
      </ResponsiveDialog>

      <ResponsiveDialog
        open={Boolean(inspectRow)}
        onClose={() => setInspectRow(null)}
        title="Catalog Item Detail"
        size="md"
      >
        {inspectRow && (
          <DetailGrid
            fields={Object.entries(inspectRow as Record<string, unknown>)
              .slice(0, 8)
              .map(([k, v]) => ({
                label: k,
                value: typeof v === 'object' ? JSON.stringify(v) : String(v ?? 'â€”'),
              }))}
            rawData={inspectRow}
          />
        )}
      </ResponsiveDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Archive this record?"
        description={`This will remove or archive â€œ${deleteTarget?.label ?? 'this record'}â€. Related bookings and live operations are protected by the server.`}
        confirmLabel="Archive"
        variant="danger"
        isPending={deleteMutation.isPending}
        onConfirm={() => { if (deleteTarget) deleteMutation.mutate(deleteTarget); }}
      />

      <ConfirmDialog
        open={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.decision === 'approved' ? 'Approve change request?' : 'Reject change request?'}
        description={`Review the proposed changes for â€œ${reviewTarget?.label ?? 'this destination'}â€ before continuing.`}
        confirmLabel={reviewTarget?.decision === 'approved' ? 'Approve' : 'Reject'}
        variant={reviewTarget?.decision === 'approved' ? 'primary' : 'danger'}
        requireNote={reviewTarget?.decision === 'rejected'}
        noteLabel="Review notes"
        notePlaceholder="Explain why this request is being rejected..."
        isPending={reviewChangeReqMutation.isPending}
        onConfirm={(note) => { if (reviewTarget) reviewChangeReqMutation.mutate({ ...reviewTarget, reviewNotes: note }); setReviewTarget(null); }}
      />
    </div>
  );
}

export default function AdminDestinationsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-surface" />}>
      <AdminDestinationsContent />
    </Suspense>
  );
}
