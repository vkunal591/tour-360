'use client';

import React, { useState } from 'react';
import { useTheme } from 'next-themes';
import { AppButton } from '@/components/ui/AppButton';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FilterTab } from '@/components/ui/CustomerDataTableCard';
import { InspectRecordDialog } from '@/components/ui/InspectRecordDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useFilteredRows } from '@/core/hooks/useFilteredRows';
import { useTableQueryState } from '@/core/hooks/useTableQueryState';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useCartStore } from '@/store/useCartStore';
import { useToastStore } from '@/store/useToastStore';
import { ThemeBannerSection, ThemeTokensAndTypography } from './helpers/ThemeBannerAndTokens';
import { ThemeControlsSection } from './helpers/ThemeControlsSection';
import { ThemeDomainCardsSection } from './helpers/ThemeDomainCardsSection';
import { ThemeFeedbackSection } from './helpers/ThemeFeedbackSection';
import { ThemeFormsSection } from './helpers/ThemeFormsSection';
import { ThemeTelemetryAndTableSection } from './helpers/ThemeTelemetryAndTableSection';
import {
  buildThemeBookingDetailFields,
  DEMO_ROWS,
  type DemoBookingRow,
} from './themeShowcaseData';

export function ThemeShowcaseScreen() {
  const { theme, setTheme } = useTheme();
  const { data: siteConfig } = usePublicSiteConfig();
  const pushToast = useToastStore((s) => s.pushToast);
  const addItem = useCartStore((s) => s.addItem);

  const [selectedPill, setSelectedPill] = useState('All');
  const [inspectRow, setInspectRow] = useState<DemoBookingRow | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<DemoBookingRow | null>(null);
  const [confirmVariant, setConfirmVariant] = useState<'primary' | 'danger'>('primary');
  const table = useTableQueryState({ initialTab: 'all', initialPageSize: 4 });

  const copyToken = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      pushToast({ variant: 'success', title: 'Token Copied', message: `${label} (${value}) copied to clipboard.` });
    } catch {
      pushToast({ variant: 'info', title: label, message: `Value: ${value}` });
    }
  };

  const filteredRows = useFilteredRows<DemoBookingRow>(
    {
      rows: DEMO_ROWS,
      searchQuery: table.searchQuery,
      getSearchValues: (r) => [r.reference, r.destination, r.city],
      predicate: (row) => {
        if (table.activeTab === 'confirmed') return row.status === 'confirmed' || row.status === 'live';
        if (table.activeTab === 'in_progress') return row.status === 'in_progress' || row.status === 'branch_quoted';
        if (table.activeTab === 'attention') return row.status === 'pending_approval' || row.status === 'escalated';
        return true;
      },
    },
    [table.activeTab],
  );

  const tableTabs: FilterTab[] = [
    { key: 'all', label: 'All Expeditions', badgeCount: DEMO_ROWS.length },
    { key: 'confirmed', label: 'Confirmed & Live', badgeCount: DEMO_ROWS.filter((r) => r.status === 'confirmed' || r.status === 'live').length },
    { key: 'in_progress', label: 'In Progress', badgeCount: DEMO_ROWS.filter((r) => r.status === 'in_progress' || r.status === 'branch_quoted').length },
    { key: 'attention', label: 'Needs Attention', badgeCount: DEMO_ROWS.filter((r) => r.status === 'pending_approval' || r.status === 'escalated').length },
  ];

  const targetRow = confirmTarget ?? DEMO_ROWS[0];

  return (
    <div className="min-h-screen bg-canvas pb-20 text-text-primary">
      <ThemeBannerSection theme={theme} onSetTheme={setTheme} />
      <main className="mx-auto max-w-7xl space-y-16 px-4 pt-12 sm:px-6 lg:px-8">
        <ThemeTokensAndTypography onCopyToken={copyToken} />
        <ThemeControlsSection selectedPill={selectedPill} onSelectPill={setSelectedPill} onCopyToken={copyToken} onNotifyCta={() => pushToast({ variant: 'success', message: 'Primary #10C327 CTA clicked!' })} />
        <ThemeFormsSection onValidated={(message) => pushToast({ variant: 'success', title: 'Journey Form Validated', message })} />
        <ThemeFeedbackSection
          onTriggerToast={(variant, title, message) => pushToast({ variant, title, message })}
          onOpenDetailDialog={() => setInspectRow(DEMO_ROWS[0])}
          onOpenConfirmDialog={(variant) => { setConfirmVariant(variant); setConfirmTarget(DEMO_ROWS[0]); }}
        />
        <ThemeDomainCardsSection
          features={siteConfig?.features}
          onSelectDemoPackage={() => pushToast({ variant: 'success', title: 'Package Selected', message: 'Kyoto Zen Walk added to your custom builder.' })}
          onAddDemoCraft={() => {
            if (!siteConfig?.features.productSales) return;
            addItem({ productId: 'theme-demo-marble-box', variantId: 'default', title: 'Pietra Dura Floral Jewellery Box', qty: 1, unitPriceMinor: 8400, currency: 'USD' });
            pushToast({ variant: 'success', title: 'Added to Tour360 Bag', message: 'Pietra Dura Jewellery Box added to cart.' });
          }}
        />
        <ThemeTelemetryAndTableSection
          rows={filteredRows}
          tabs={tableTabs}
          tableTab={table.activeTab}
          onTabChange={table.setActiveTab}
          tableSearch={table.searchQuery}
          onSearchChange={table.setSearchQuery}
          onReset={() => { table.setActiveTab('all'); table.resetFilters(); }}
          tablePage={table.page}
          onPageChange={table.setPage}
          onInspectRow={setInspectRow}
          onLaunchRow={(row) => pushToast({ variant: 'success', title: 'Session Ready', message: `${row.reference} (${row.destination}) launched.` })}
          onCancelRow={(row) => { setConfirmVariant('danger'); setConfirmTarget(row); }}
          onExportCsv={() => pushToast({ variant: 'info', message: 'Exported emerald theme ledger CSV.' })}
        />
      </main>

      <InspectRecordDialog
        item={inspectRow}
        onClose={() => setInspectRow(null)}
        icon="eye"
        title={(row) => `Expedition Snapshot · ${row.reference}`}
        subtitle={(row) => `${row.destination} — ${row.city}`}
        badge={(row) => <StatusBadge status={row.status} />}
        fields={buildThemeBookingDetailFields}
        footer={(row) => (
          <>
            <AppButton variant="secondary" onClick={() => setInspectRow(null)}>Close</AppButton>
            <AppButton icon="video360" onClick={() => { setInspectRow(null); pushToast({ variant: 'success', message: `Opened ${row.reference} stream channel.` }); }}>Enter 360° Room</AppButton>
          </>
        )}
      />

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={(note) => {
          setConfirmTarget(null);
          pushToast({
            variant: confirmVariant === 'danger' ? 'warning' : 'success',
            title: confirmVariant === 'danger' ? 'Cancellation Confirmed' : 'Action Confirmed',
            message: note ? `Recorded for ${targetRow.reference}: "${note}"` : `Processed ${targetRow.reference} successfully.`,
          });
        }}
        title={confirmVariant === 'danger' ? `Cancel ${targetRow.reference}?` : `Confirm ${targetRow.reference} Slot?`}
        description={confirmVariant === 'danger' ? 'This tests the danger variant and required audit note input inside ConfirmDialog.' : 'Locks the primary #10C327 confirmation state and notifies the local branch guide.'}
        confirmLabel={confirmVariant === 'danger' ? 'Cancel Expedition' : 'Lock 360° Slot'}
        variant={confirmVariant}
        requireNote={confirmVariant === 'danger'}
        noteLabel="Reason for cancellation"
        notePlaceholder="e.g. Rescheduling for next sunrise slot"
      />
    </div>
  );
}
