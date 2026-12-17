'use client';

import React from 'react';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { CustomerBookingItem, hasAcceptableQuote } from '../bookings.model';

interface BookingInspectExtrasProps {
  booking: CustomerBookingItem;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  isUpdatingQuote: boolean;
  onRespondQuote: (bookingId: string, accept: boolean) => void;
}

export function BookingInspectExtras({
  booking,
  formatPrice,
  isUpdatingQuote,
  onRespondQuote,
}: BookingInspectExtrasProps) {
  const activities = booking.activityRequests ?? [];
  if (activities.length === 0) return null;

  const canRespond = hasAcceptableQuote(booking);

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-elevated/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
          Custom Activity Branch Quotes
        </p>
        <span className="font-mono text-[11px] font-semibold text-primary">
          {activities.length} request{activities.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-2.5">
        {activities.map((activity) => (
          <div
            key={activity.id}
            className="rounded-xl border border-border bg-surface p-3 text-xs"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="font-semibold text-text-primary">{activity.description}</p>
              <span className="shrink-0 font-mono font-bold text-primary">
                +{formatPrice(activity.extraChargeMinor, activity.currency as CurrencyCode)}
              </span>
            </div>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-text-muted">
              Status: {activity.feasibilityStatus.replace(/_/g, ' ')}
            </p>
            {activity.branchNotes && (
              <p className="mt-1 text-[11px] text-text-secondary">
                Branch note: {activity.branchNotes}
              </p>
            )}
          </div>
        ))}
      </div>

      {canRespond && (
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          <AppButton
            variant="danger"
            size="sm"
            icon="xCircle"
            disabled={isUpdatingQuote}
            onClick={() => onRespondQuote(booking.id, false)}
          >
            Decline Add-On
          </AppButton>
          <AppButton
            variant="outline-success"
            size="sm"
            icon="checkCircle"
            loading={isUpdatingQuote}
            onClick={() => onRespondQuote(booking.id, true)}
          >
            Accept Quote & Proceed
          </AppButton>
        </div>
      )}
    </div>
  );
}
