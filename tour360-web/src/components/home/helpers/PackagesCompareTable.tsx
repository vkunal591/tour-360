'use client';

import React from 'react';
import Link from 'next/link';
import type { CurrencyCode } from '@tour360/shared-contracts';
import { formatExpLabel, type ShowcaseTourItem } from './packagesShowcase.model';

interface PackagesCompareTableProps {
  packages: ShowcaseTourItem[];
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onInspect: (pkg: ShowcaseTourItem) => void;
}

export function PackagesCompareTable({ packages, formatPrice, onInspect }: PackagesCompareTableProps) {
  return (
    <div className="mt-5 overflow-x-auto rounded-2xl border border-border bg-surface shadow-sm">
      <table className="w-full min-w-[740px] text-left text-xs">
        <thead className="border-b border-border bg-elevated text-[11px] uppercase tracking-wider text-text-muted">
          <tr>
            <th className="px-4 py-3">Experience</th>
            <th className="px-4 py-3">Format &amp; Mode</th>
            <th className="px-4 py-3">Duration</th>
            <th className="px-4 py-3">Booking Options</th>
            <th className="px-4 py-3">Languages</th>
            <th className="px-4 py-3">Price</th>
            <th className="px-4 py-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {packages.map((pkg) => (
            <tr key={pkg.id} className="transition hover:bg-elevated/50">
              <td className="px-4 py-3">
                <p className="font-extrabold text-text-primary">{pkg.title}</p>
                <p className="text-[11px] text-text-muted">{pkg.destination?.name ?? 'Destination not provided'} · {pkg.destination?.country?.name ?? ''}</p>
              </td>
              <td className="px-4 py-3">
                <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">{formatExpLabel(pkg.experienceType)}</span>
                <span className="ml-1.5 text-[11px] text-text-secondary">{pkg.deliveryMode === 'live' ? 'Live' : 'VOD'}</span>
              </td>
              <td className="px-4 py-3 font-mono font-semibold text-text-primary">{pkg.durationMinutes} min</td>
              <td className="px-4 py-3 capitalize text-text-secondary">{(pkg.bookingModes ?? ['public', 'private']).join(', ')} (up to {pkg.maxParticipants ?? 20})</td>
              <td className="px-4 py-3 font-mono uppercase text-text-secondary">{pkg.supportedLanguages.join(', ')}</td>
              <td className="px-4 py-3 font-mono font-extrabold text-primary tabular-nums">{formatPrice(pkg.basePriceMinor, pkg.baseCurrency)}</td>
              <td className="px-4 py-3 text-right">
                <div className="inline-flex items-center gap-1.5">
                  <button type="button" onClick={() => onInspect(pkg)} className="rounded-full border border-border px-3 py-1 font-bold text-text-primary hover:border-primary hover:text-primary">Slots</button>
                  <Link href={`/bookings/new?packageId=${pkg.id}&destination=${pkg.destination?.slug ?? ''}`} className="rounded-full bg-primary px-3 py-1 font-bold text-on-primary hover:bg-primary-hover">Book</Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
