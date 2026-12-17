'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { useAppTranslation } from '@/lib/i18n';
import {
  coverImageForPackage,
  fetchPackageAvailability,
  fetchPackageDetail,
  formatExpLabel,
  formatSlotTime,
  getIsoDateOffset,
  type ShowcaseTourItem,
} from './packagesShowcase.model';

export function PackagePreviewDialog({ pkg, onClose }: { pkg: ShowcaseTourItem | null; onClose: () => void }) {
  const router = useRouter();
  const { formatPrice } = useAppTranslation();
  const [selectedDate, setSelectedDate] = useState(() => getIsoDateOffset(0));
  const [selectedLang, setSelectedLang] = useState('en');
  const [selectedMode, setSelectedMode] = useState('private');
  const [guests, setGuests] = useState(2);
  const [pickedSlotStart, setPickedSlotStart] = useState<string | null>(null);

  useEffect(() => {
    if (!pkg) return;
    setSelectedDate(getIsoDateOffset(0));
    setSelectedLang(pkg.supportedLanguages[0] ?? 'en');
    setSelectedMode(pkg.bookingModes?.[0] ?? '');
    setGuests(Math.min(pkg.maxParticipants ?? 20, Math.max(pkg.minParticipants ?? 1, 2)));
    setPickedSlotStart(null);
  }, [pkg]);

  const { data: liveDetail } = useQuery({
    queryKey: ['pkg-preview', 'detail', pkg?.id],
    enabled: Boolean(pkg?.id),
    queryFn: () => fetchPackageDetail(pkg!.id),
  });

  const { data: slots = [], isLoading: slotsLoading } = useQuery({
    queryKey: ['pkg-preview', 'availability', pkg?.id, selectedDate, selectedLang],
    enabled: Boolean(pkg?.id && selectedDate),
    queryFn: () => fetchPackageAvailability(pkg!.id, selectedDate, selectedLang),
  });

  if (!pkg) return null;
  const resolved = liveDetail ?? pkg;
  const modes = resolved.bookingModes ?? [];
  const minGuests = resolved.minParticipants ?? 1;
  const maxGuests = resolved.maxParticipants ?? 20;
  const inclusions = (Array.isArray(resolved.inclusions) ? resolved.inclusions : []).filter((x): x is string => typeof x === 'string');
  const cancelNote = resolved.cancellationPolicy?.note ?? 'Cancellation details are not provided for this package.';
  const previewImage = coverImageForPackage(resolved);
  const estimatedTotalMinor = Number(resolved.basePriceMinor) * guests;

  const proceedToBooking = () => {
    const params = new URLSearchParams({ packageId: resolved.id, destination: resolved.destination?.slug ?? '', mode: selectedMode, guests: String(guests), lang: selectedLang });
    onClose();
    router.push(`/bookings/new?${params.toString()}`);
  };

  return (
    <ResponsiveDialog
      open={Boolean(pkg)}
      onClose={onClose}
      title={resolved.title}
      subtitle={`${formatExpLabel(resolved.experienceType)} · ${resolved.durationMinutes} min · ${resolved.destination?.name ?? 'Destination not provided'}`}
      size="lg"
      zIndexClass="z-[60]"
      footer={
        <>
          <AppButton variant="secondary" onClick={onClose}>Close</AppButton>
          <AppButton icon="arrowRight" onClick={proceedToBooking}>
            {pickedSlotStart ? 'Reserve Selected Slot' : 'Continue to Booking'} · {formatPrice(estimatedTotalMinor, resolved.baseCurrency)}
          </AppButton>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-5 md:grid-cols-[0.9fr,1.1fr]">
          <div className="space-y-4">
            <div className="relative h-48 overflow-hidden rounded-2xl border border-border bg-slate-900">
              {previewImage ? <img src={previewImage} alt={resolved.title} className="h-full w-full object-cover" /> : <div className="flex h-full w-full items-center justify-center bg-elevated text-xs text-text-muted">No package media available</div>}
              <span className="absolute left-3 top-3 rounded-full bg-slate-950/75 px-3 py-1 text-[10px] font-bold uppercase text-white backdrop-blur">
                {resolved.deliveryMode === 'live' ? 'Live Hosted Walk' : 'On-Demand Interactive'}
              </span>
            </div>

            <div className="space-y-3 rounded-2xl border border-border bg-elevated p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">Booking Mode</span>
                <div className="flex flex-wrap gap-1">
                  {modes.map((m) => (
                    <button key={m} type="button" onClick={() => setSelectedMode(m)} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize transition ${selectedMode === m ? 'bg-primary text-on-primary' : 'border border-border bg-surface text-text-secondary hover:text-text-primary'}`}>{m}</button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">Guests ({minGuests}–{maxGuests})</span>
                <div className="flex items-center gap-2">
                  <button type="button" disabled={guests <= minGuests} onClick={() => setGuests((g) => Math.max(minGuests, g - 1))} className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary disabled:opacity-40">−</button>
                  <span className="w-7 text-center font-mono text-xs font-extrabold text-text-primary tabular-nums">{guests}</span>
                  <button type="button" disabled={guests >= maxGuests} onClick={() => setGuests((g) => Math.min(maxGuests, g + 1))} className="flex h-7 w-7 items-center justify-center rounded-full border border-border bg-surface text-xs font-bold text-text-primary disabled:opacity-40">+</button>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5 text-xs">
                <span className="text-text-muted">Estimated Total</span>
                <span className="font-mono text-base font-extrabold text-primary tabular-nums">{formatPrice(estimatedTotalMinor, resolved.baseCurrency)}</span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2.5 rounded-2xl border border-border bg-surface p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-primary">Live Guide Availability</span>
                <div className="flex items-center gap-1.5">
                  {[{ label: 'Today', val: getIsoDateOffset(0) }, { label: 'Tomorrow', val: getIsoDateOffset(1) }].map((d) => (
                    <button key={d.label} type="button" onClick={() => { setSelectedDate(d.val); setPickedSlotStart(null); }} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${selectedDate === d.val ? 'bg-primary text-on-primary' : 'border border-border bg-elevated text-text-secondary hover:text-text-primary'}`}>{d.label}</button>
                  ))}
                  <input type="date" aria-label="Pick tour date" value={selectedDate} min={getIsoDateOffset(0)} onChange={(e) => { if (e.target.value) { setSelectedDate(e.target.value); setPickedSlotStart(null); } }} className="rounded-lg border border-border bg-elevated px-2 py-0.5 font-mono text-[11px] text-text-primary outline-none" />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-text-muted">Language:</span>
                {resolved.supportedLanguages.map((lang) => (
                  <button key={lang} type="button" onClick={() => { setSelectedLang(lang); setPickedSlotStart(null); }} className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${selectedLang === lang ? 'bg-primary-soft text-primary' : 'border border-border text-text-secondary'}`}>{lang}</button>
                ))}
              </div>
              {slotsLoading ? (
                <div className="space-y-2 pt-1"><div className="h-10 animate-pulse rounded-xl bg-elevated" /><div className="h-10 animate-pulse rounded-xl bg-elevated" /></div>
              ) : slots.length > 0 ? (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {slots.slice(0, 6).map((slot) => (
                    <button key={`${slot.guideId}-${slot.startAtUtc}`} type="button" onClick={() => setPickedSlotStart(slot.startAtUtc)} className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition ${pickedSlotStart === slot.startAtUtc ? 'border-primary bg-primary-soft text-text-primary' : 'border-border bg-elevated text-text-primary hover:border-primary/45'}`}>
                      <div>
                        <p className="font-bold">{formatSlotTime(slot.startAtUtc, slot.timezone)} – {formatSlotTime(slot.endAtUtc, slot.timezone)} <span className="text-[10px] font-normal text-text-muted">({slot.timezone})</span></p>
                        <p className="text-[11px] text-text-secondary">Guide: {slot.guideName}</p>
                      </div>
                      <span className="rounded-full bg-surface px-2 py-0.5 font-mono text-[10px] font-bold text-primary">{slot.seatsAvailable} seats</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-border bg-elevated p-3 text-xs text-text-secondary">Custom private slot requests can be scheduled on any date inside Booking.</p>
              )}
            </div>

            {inclusions.length > 0 && (
              <div className="rounded-2xl border border-border bg-surface p-4">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-text-muted">What Is Included</span>
                <ul className="mt-2 space-y-1.5 text-xs text-text-secondary">
                  {inclusions.map((inc) => (
                    <li key={inc} className="flex items-start gap-2"><AppIcon name="checkCircle" size={14} className="mt-0.5 shrink-0 text-emerald-600" /><span>{inc}</span></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <DetailGrid fields={[{ label: 'Experience Format', value: formatExpLabel(resolved.experienceType) }, { label: 'Duration', value: `${resolved.durationMinutes} minutes` }, { label: 'Country', value: resolved.destination?.country?.name ?? 'Not provided' }, { label: 'Cancellation Policy', value: cancelNote }]} />
      </div>
    </ResponsiveDialog>
  );
}
