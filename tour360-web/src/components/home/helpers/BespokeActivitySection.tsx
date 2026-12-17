'use client';

import React from 'react';
import type { BespokeActivityOption, CurrencyCode } from '@tour360/shared-contracts';

interface BespokeActivitySectionProps {
  options: BespokeActivityOption[];
  selectedOptionIds: string[];
  conciergeFeeMinor: number;
  notes: string;
  notesPlaceholder: string;
  couponCode: string;
  couponPlaceholder: string;
  showPromotions: boolean;
  currency: CurrencyCode;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onToggleOption: (id: string) => void;
  onNotesChange: (v: string) => void;
  onCouponChange: (v: string) => void;
}

export function BespokeActivitySection({
  options,
  selectedOptionIds,
  conciergeFeeMinor,
  notes,
  notesPlaceholder,
  couponCode,
  couponPlaceholder,
  showPromotions,
  currency,
  formatPrice,
  onToggleOption,
  onNotesChange,
  onCouponChange,
}: BespokeActivitySectionProps) {
  const hasConciergeTrigger = selectedOptionIds.length > 0 || notes.trim().length > 0;

  return (
    <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-white/10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Custom Activity &amp; Focus Requests
        </span>
        {conciergeFeeMinor > 0 && hasConciergeTrigger && (
          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
            +{formatPrice(conciergeFeeMinor, currency)} Concierge Fee
          </span>
        )}
      </div>

      {options.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {options.map((opt) => {
            const active = selectedOptionIds.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onToggleOption(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-xs'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                <span>{opt.label}</span>
                {opt.extraMinor > 0 && (
                  <span className={`font-mono text-[10px] ${active ? 'text-slate-900' : 'text-emerald-600 dark:text-emerald-400'}`}>
                    +{formatPrice(opt.extraMinor, currency)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      <textarea
        rows={2}
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        placeholder={notesPlaceholder}
        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-emerald-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
      />

      {showPromotions && (
        <input
          type="text"
          value={couponCode}
          onChange={(e) => onCouponChange(e.target.value.toUpperCase())}
          placeholder={couponPlaceholder}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs uppercase text-slate-900 outline-none placeholder:normal-case placeholder:font-sans placeholder:text-slate-400 focus:border-emerald-500 dark:border-white/15 dark:bg-slate-900 dark:text-slate-100"
        />
      )}
    </div>
  );
}
