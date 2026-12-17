'use client';

import React from 'react';
import type { BespokeFormConfig, CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { BespokeActivitySection } from './BespokeActivitySection';
import { BespokeSpotlightHeader } from './BespokeSpotlightHeader';
import type { BespokeHubPin } from './bespokeEarthMath';
import { type PlannerTourItem } from './journeyPlannerUtils';

interface BespokeConfiguratorCardProps {
  bespoke: BespokeFormConfig;
  features?: SiteFeatureFlags;
  selectedHub: BespokeHubPin;
  formatFilter: string;
  matchingTours: PlannerTourItem[];
  selectedTour: PlannerTourItem | null;
  travelerName: string;
  sessionMode: string;
  guests: number;
  maxGuests: number;
  preferredDate: string;
  todayIso: string;
  timeWindowId: string;
  language: string;
  languageOptions: Array<{ value: string; label: string }>;
  pacingStyle: string;
  selectedOptionIds: string[];
  notes: string;
  couponCode: string;
  estimatedTotalMinor: number;
  currency: CurrencyCode;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onFormatChange: (fmt: string) => void;
  onTravelerNameChange: (v: string) => void;
  onSelectTour: (tourId: string) => void;
  onModeChange: (mode: string) => void;
  onGuestsChange: (n: number) => void;
  onDateChange: (d: string) => void;
  onTimeWindowChange: (id: string) => void;
  onLanguageChange: (lang: string) => void;
  onPacingChange: (id: string) => void;
  onToggleOption: (id: string) => void;
  onNotesChange: (v: string) => void;
  onCouponChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 outline-none focus:border-emerald-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100';

export function BespokeConfiguratorCard(p: BespokeConfiguratorCardProps) {
  const activePacingLabel = p.bespoke.pacingStyles.find((s) => s.id === p.pacingStyle)?.label ?? 'Custom Pacing';

  return (
    <form
      data-bespoke-card="true"
      onSubmit={p.onSubmit}
      className="flex h-full flex-col overflow-hidden bg-white dark:bg-[#0D131D]"
    >
      <BespokeSpotlightHeader
        selectedHub={p.selectedHub}
        selectedTour={p.selectedTour}
        features={p.features}
        formatFilter={p.formatFilter}
        onFormatChange={p.onFormatChange}
      />

      <div className="flex-1 space-y-2.5 overflow-y-auto p-3.5 sm:p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {p.bespoke.allowTravelerNameEdit && (
            <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Traveler Name (optional)
              <input type="text" value={p.travelerName} onChange={(e) => p.onTravelerNameChange(e.target.value)} placeholder="Guest or group lead name" className={`${inputCls} mt-1`} />
            </label>
          )}
          <label className={`block text-[11px] font-bold text-slate-700 dark:text-slate-300 ${p.bespoke.allowTravelerNameEdit ? '' : 'sm:col-span-2'}`}>
            <span className="flex items-center justify-between">
              <span>Tour Package</span>
              <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">Walk View 0x</span>
            </span>
            <select value={p.selectedTour?.id ?? ''} onChange={(e) => p.onSelectTour(e.target.value)} className={`${inputCls} mt-1`}>
              {p.matchingTours.length === 0 && <option value="">No matching published tour</option>}
              {p.matchingTours.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.destination?.name ? `[${t.destination.name.split('—')[0].trim()}] ` : ''}{t.title} · {p.formatPrice(t.basePriceMinor, t.baseCurrency)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Session Room Mode</span>
            <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-4">
              {p.bespoke.sessionModes.filter((m) => m.enabled).map((m) => (
                <button key={m.id} type="button" onClick={() => p.onModeChange(m.id)} className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition ${p.sessionMode === m.id ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'}`}>
                  {m.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Guests (Max {p.maxGuests})</span>
            <div className="mt-1 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-white/15 dark:bg-slate-900">
              <button type="button" onClick={() => p.onGuestsChange(Math.max(1, p.guests - 1))} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white">−</button>
              <span className="font-mono text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">{p.guests} pax</span>
              <button type="button" onClick={() => p.onGuestsChange(Math.min(p.maxGuests, p.guests + 1))} className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-sm font-bold text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white">+</button>
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Preferred Date (UTC)
            <input type="date" min={p.todayIso} value={p.preferredDate} onChange={(e) => p.onDateChange(e.target.value)} className={`${inputCls} mt-1`} />
          </label>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Start Window (UTC)</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {p.bespoke.timeWindows.filter((w) => w.enabled).map((w) => (
                <button key={w.id} type="button" onClick={() => p.onTimeWindowChange(w.id)} className={`rounded-lg border px-2 py-1.5 text-[10px] font-bold ${p.timeWindowId === w.id ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'}`}>
                  {w.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Live Guide Language</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {p.languageOptions.map((l) => (
                <button key={l.value} type="button" onClick={() => p.onLanguageChange(l.value)} className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${p.language === l.value ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'}`}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">Camera &amp; Pacing Style</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {p.bespoke.pacingStyles.filter((s) => s.enabled).map((s) => (
                <button key={s.id} type="button" onClick={() => p.onPacingChange(s.id)} className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${p.pacingStyle === s.id ? 'border-emerald-500 bg-emerald-500 text-slate-950' : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300'}`}>
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <BespokeActivitySection
          options={p.bespoke.customActivityOptions.filter((o) => o.enabled)}
          selectedOptionIds={p.selectedOptionIds}
          conciergeFeeMinor={p.bespoke.customFeeMinor}
          notes={p.notes}
          notesPlaceholder={p.bespoke.notesPlaceholder}
          couponCode={p.couponCode}
          couponPlaceholder={p.bespoke.couponPlaceholder}
          showPromotions={p.features?.promotions !== false}
          currency={p.currency}
          formatPrice={p.formatPrice}
          onToggleOption={p.onToggleOption}
          onNotesChange={p.onNotesChange}
          onCouponChange={p.onCouponChange}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-white">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Estimated Quote ({p.currency}) · {activePacingLabel}
            </p>
            <p className="font-mono text-lg font-extrabold tabular-nums text-emerald-400">
              {p.formatPrice(p.estimatedTotalMinor, p.currency)}
            </p>
          </div>
          <button type="submit" disabled={!p.selectedTour} className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow transition hover:bg-emerald-400 disabled:opacity-50">
            <span>{p.bespoke.ctaLabel}</span>
            <AppIcon name="arrowRight" size={14} />
          </button>
        </div>
      </div>
    </form>
  );
}
