'use client';

import React from 'react';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';

interface ThemeFeedbackSectionProps {
  onTriggerToast: (variant: 'success' | 'info' | 'warning' | 'error', title: string, message: string) => void;
  onOpenDetailDialog: () => void;
  onOpenConfirmDialog: (variant: 'primary' | 'danger') => void;
}

export function ThemeFeedbackSection({
  onTriggerToast,
  onOpenDetailDialog,
  onOpenConfirmDialog,
}: ThemeFeedbackSectionProps) {
  return (
    <section id="feedback" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-primary">05 · Feedback, Alerts &amp; Modals</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">Live Toast Stack, Alert Banners &amp; Dialog Layers</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-3xl border border-border bg-surface p-6 shadow-sm">
          <h3 className="text-sm font-extrabold text-text-primary">Trigger Live Toasts</h3>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => onTriggerToast('success', '360° Slot Reserved', 'Your sunrise camera feed with Taj Heritage Guide is locked.')} className="rounded-full bg-success px-4 py-2 text-xs font-bold text-white transition hover:opacity-90">Trigger Success Toast</button>
            <button type="button" onClick={() => onTriggerToast('info', 'Escrow Rate Synced', 'Multi-currency rates refreshed for INR / USD / EUR.')} className="rounded-full bg-sky-accent px-4 py-2 text-xs font-bold text-slate-950 transition hover:opacity-90">Trigger Info Toast</button>
            <button type="button" onClick={() => onTriggerToast('warning', 'Low Bandwidth Fallback', 'Switched stream bitrate smoothly to preserve 60fps orbit.')} className="rounded-full bg-warning px-4 py-2 text-xs font-bold text-white transition hover:opacity-90">Trigger Warning Toast</button>
            <button type="button" onClick={() => onTriggerToast('error', 'Payment Hold Notice', 'Card issuer verification required before craft dispatch.')} className="rounded-full bg-danger px-4 py-2 text-xs font-bold text-white transition hover:opacity-90">Trigger Error Toast</button>
          </div>

          <div className="mt-4 space-y-2.5 pt-3">
            <div className="flex items-start gap-3 rounded-2xl border border-border bg-primary-soft p-3.5">
              <AppIcon name="checkCircle" size={18} className="mt-0.5 shrink-0 text-primary" />
              <div className="text-xs">
                <p className="font-extrabold text-text-primary">Emerald Primary Callout</p>
                <p className="text-text-secondary">Harmonized soft mint surface paired with #10C327 confirmation iconography.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-border bg-warning-bg p-3.5">
              <AppIcon name="alertTriangle" size={18} className="mt-0.5 shrink-0 text-warning" />
              <div className="text-xs">
                <p className="font-extrabold text-warning">Headset Calibration Reminder</p>
                <p className="text-text-secondary">WebXR room-scale bounds optional for seated 360° sightseeing mode.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border bg-surface p-6 shadow-sm">
          <div className="space-y-2">
            <h3 className="text-sm font-extrabold text-text-primary">Interactive Dialog &amp; DetailGrid Showcase</h3>
            <p className="text-xs leading-relaxed text-text-secondary">
              Open Tour360&apos;s responsive focus-trapped dialogs styled with the emerald palette and keyboard-accessible Escape / Tab handling.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <AppButton icon="eye" onClick={onOpenDetailDialog}>Open ResponsiveDialog</AppButton>
            <AppButton variant="secondary" icon="checkCircle" onClick={() => onOpenConfirmDialog('primary')}>Confirm Dialog (Primary)</AppButton>
            <AppButton variant="danger" icon="trash" onClick={() => onOpenConfirmDialog('danger')}>Confirm Dialog (Danger)</AppButton>
          </div>
        </div>
      </div>
    </section>
  );
}
