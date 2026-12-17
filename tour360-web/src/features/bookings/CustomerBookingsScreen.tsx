'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { RowActionItem } from '@/components/ui/RowActionMenu';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { cancelCustomerBooking, confirmBookingActivities, fetchCustomerBookings } from './bookings.api';
import {
  bookingMatchesTab,
  buildBookingDetailFields,
  buildBookingTabs,
  CustomerBookingItem,
  FALLBACK_BOOKINGS,
  hasAcceptableQuote,
  hasQuoteActivity,
} from './bookings.model';
import { BookingAnalyticsSection } from './helpers/BookingAnalyticsSection';
import { BookingInspectExtras } from './helpers/BookingInspectExtras';
import { BookingsTableSection } from './helpers/BookingsTableSection';

export function CustomerBookingsScreen() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const accessToken = useAuthStore((s) => s.accessToken);

  const table = useTableQueryState({ initialTab: searchParams.get('tab') ?? 'all', initialStatus: 'all', initialPageSize: 10 });
  const [inspectRow, setInspectRow] = useState<CustomerBookingItem | null>(null);
  const [cancelTarget, setCancelTarget] = useState<CustomerBookingItem | null>(null);

  useEffect(() => {
    table.setActiveTab(searchParams.get('tab') ?? 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const { data: liveBookings, isLoading } = useQuery({
    queryKey: QUERY_KEYS.bookings(),
    enabled: Boolean(accessToken),
    queryFn: fetchCustomerBookings,
  });

  const bookings = useMemo(() => {
    if (liveBookings && liveBookings.length > 0) return liveBookings;
    return accessToken ? (liveBookings ?? []) : FALLBACK_BOOKINGS;
  }, [liveBookings, accessToken]);

  const cancelMutation = useToastMutation({
    mutationFn: cancelCustomerBooking,
    invalidateKeys: [QUERY_KEYS.bookings()],
    successMessage: 'Booking cancelled cleanly.',
    onSuccess: () => setCancelTarget(null),
  });

  const quoteMutation = useToastMutation({
    mutationFn: confirmBookingActivities,
    invalidateKeys: [QUERY_KEYS.bookings()],
    successMessage: (_, vars) =>
      vars.accept ? 'Custom activity quote accepted! Proceed to payment.' : 'Custom activity add-on declined.',
  });

  const filtered = useFilteredRows<CustomerBookingItem>(
    {
      rows: bookings,
      searchQuery: table.searchQuery,
      getSearchValues: (b) => [b.bookingCode, b.packageSnapshot?.title, b.branch?.name],
      predicate: (b) => bookingMatchesTab(b, table.activeTab) && (table.statusFilter === 'all' || b.bookingType === table.statusFilter),
    },
    [table.activeTab, table.statusFilter],
  );

  const confirmedCount = bookings.filter((b) => ['confirmed', 'in_progress'].includes(b.status)).length;
  const quotesCount = bookings.filter(hasQuoteActivity).length;
  const vrSessionsCount = bookings.filter((b) => b.packageSnapshot?.experienceType === 'vr_webxr').length;

  const getRowActions = (b: CustomerBookingItem): RowActionItem[] => [
    { label: 'Inspect Snapshot', icon: 'eye', onClick: () => setInspectRow(b) },
    { label: 'Join 360° VR Room', icon: 'vrHeadset', hidden: !['confirmed', 'in_progress'].includes(b.status), onClick: () => router.push(`/vr-room/${b.id}`) },
    { label: 'Accept Activity Quote', icon: 'checkCircle', variant: 'success', hidden: !hasAcceptableQuote(b), onClick: () => quoteMutation.mutate({ bookingId: b.id, accept: true }) },
    { label: 'Decline Add-On', icon: 'xCircle', variant: 'danger', hidden: !hasAcceptableQuote(b), onClick: () => quoteMutation.mutate({ bookingId: b.id, accept: false }) },
    { label: 'Cancel Booking', icon: 'trash', variant: 'danger', hidden: !accessToken || ['completed', 'cancelled', 'refunded'].includes(b.status), onClick: () => setCancelTarget(b) },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Customer Journey Workspace"
        title="Your Virtual Tours"
        subtitle="Track upcoming guided 360° rooms, WebXR bookings, family passes, and branch-quoted heritage add-ons."
        actions={siteConfig?.features.tourBookings ? <Link href="/bookings/new"><AppButton icon="plus">Book Virtual Tour</AppButton></Link> : null}
      />
      <BookingAnalyticsSection
        totalCount={bookings.length}
        confirmedCount={confirmedCount}
        quotesCount={quotesCount}
        vrSessionsCount={vrSessionsCount}
        totalMinutes={bookings.length * 45}
        confirmedPct={Math.round((confirmedCount / Math.max(1, bookings.length)) * 100)}
        quotesPct={Math.round((quotesCount / Math.max(1, bookings.length)) * 100)}
      />
      <BookingsTableSection
        rows={filtered}
        tabs={buildBookingTabs(bookings.length, confirmedCount, quotesCount)}
        activeTab={table.activeTab}
        onTabChange={table.setActiveTab}
        searchQuery={table.searchQuery}
        onSearchChange={table.setSearchQuery}
        modeFilter={table.statusFilter}
        onModeFilterChange={table.setStatusFilter}
        onReset={() => { table.setActiveTab('all'); table.resetFilters(); }}
        page={table.page}
        pageSize={table.pageSize}
        onPageChange={table.setPage}
        onPageSizeChange={table.setPageSize}
        isLoading={isLoading}
        formatPrice={formatPrice}
        onInspect={setInspectRow}
        getRowActions={getRowActions}
      />
      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        icon="compass"
        title={(b) => b.packageSnapshot?.title ?? 'Virtual Tour Booking'}
        subtitle={(b) => `${b.bookingCode} · ${b.branch?.name ?? 'Operating Branch'}`}
        badge={(b) => <StatusBadge status={b.status} />}
        fields={(b) => buildBookingDetailFields(b, formatPrice)}
        extraContent={(b) => (
          <BookingInspectExtras
            booking={b}
            formatPrice={formatPrice}
            isUpdatingQuote={quoteMutation.isPending}
            onRespondQuote={(bookingId, accept) => quoteMutation.mutate({ bookingId, accept })}
          />
        )}
      />
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={(note) => { if (cancelTarget) cancelMutation.mutate({ id: cancelTarget.id, reason: note }); }}
        title={`Cancel ${cancelTarget?.bookingCode ?? 'Booking'}?`}
        description="This releases your locked virtual tour slot and notifies the operating branch."
        confirmLabel="Cancel Booking"
        variant="danger"
        isPending={cancelMutation.isPending}
        requireNote
        noteLabel="Cancellation Reason (Optional)"
        notePlaceholder="Schedule change, travel update..."
      />
    </div>
  );
}
