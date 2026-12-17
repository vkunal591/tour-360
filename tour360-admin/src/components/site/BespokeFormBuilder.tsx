'use client';

import React from 'react';
import {
  DEFAULT_BESPOKE_FORM_CONFIG,
  type BespokeFormConfig,
  type PublicSiteConfig,
} from '@tour360/shared-contracts';
import { BespokeOptionListEditors } from './helpers/BespokeOptionListEditors';

const inputCls =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary';

export function BespokeFormBuilder({
  config,
  onChange,
}: {
  config: PublicSiteConfig;
  onChange: (next: PublicSiteConfig) => void;
}) {
  const bespoke = config.bespokeForm ?? DEFAULT_BESPOKE_FORM_CONFIG;
  const update = (patch: Partial<BespokeFormConfig>) =>
    onChange({ ...config, bespokeForm: { ...bespoke, ...patch } });

  return (
    <section className="space-y-5 rounded-3xl border border-border bg-surface p-5 shadow-xs">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
          Section 5 — Bespoke Custom Journey Form Builder
        </p>
        <h2 className="mt-1 text-lg font-extrabold text-text-primary">
          Customize Storefront Studio Labels, Limits &amp; Add-On Pricing
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Changes here sync live to the public 3D Earth Bespoke Studio Card and backend booking quote validation.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="text-xs font-semibold text-text-secondary">
          Section Headline
          <input className={inputCls} value={bespoke.sectionTitle} onChange={(e) => update({ sectionTitle: e.target.value })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary">
          Primary CTA Button Label
          <input className={inputCls} value={bespoke.ctaLabel} onChange={(e) => update({ ctaLabel: e.target.value })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary md:col-span-2">
          Section Subtitle
          <input className={inputCls} value={bespoke.sectionSubtitle} onChange={(e) => update({ sectionSubtitle: e.target.value })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary">
          Custom Notes Placeholder
          <input className={inputCls} value={bespoke.notesPlaceholder} onChange={(e) => update({ notesPlaceholder: e.target.value })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary">
          Promo Code Placeholder
          <input className={inputCls} value={bespoke.couponPlaceholder} onChange={(e) => update({ couponPlaceholder: e.target.value })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary">
          Guest Stepper Cap (1–100)
          <input type="number" min={1} max={100} className={inputCls} value={bespoke.maxGuests} onChange={(e) => update({ maxGuests: Math.max(1, Math.min(100, Number(e.target.value) || 1)) })} />
        </label>
        <label className="text-xs font-semibold text-text-secondary">
          Base Custom Concierge Fee (minor units)
          <input type="number" min={0} className={inputCls} value={bespoke.customFeeMinor} onChange={(e) => update({ customFeeMinor: Math.max(0, Number(e.target.value) || 0) })} />
        </label>
        <label className="flex items-center gap-2 text-xs font-semibold text-text-secondary md:col-span-2">
          <input
            type="checkbox"
            checked={bespoke.allowTravelerNameEdit}
            onChange={(e) => update({ allowTravelerNameEdit: e.target.checked })}
            className="h-4 w-4 accent-primary"
          />
          Allow travelers to enter optional Traveler Name in studio configurator
        </label>
      </div>

      <div className="rounded-xl border border-border p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">
          Session Room Modes
        </h3>
        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {bespoke.sessionModes.map((mode, idx) => (
            <div key={mode.id} className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-3 py-2">
              <input
                type="checkbox"
                checked={mode.enabled}
                onChange={(e) =>
                  update({
                    sessionModes: bespoke.sessionModes.map((x, i) =>
                      i === idx ? { ...x, enabled: e.target.checked } : x,
                    ),
                  })
                }
                className="h-4 w-4 accent-primary"
              />
              <input
                className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-text-primary outline-none"
                value={mode.label}
                onChange={(e) =>
                  update({
                    sessionModes: bespoke.sessionModes.map((x, i) =>
                      i === idx ? { ...x, label: e.target.value } : x,
                    ),
                  })
                }
              />
            </div>
          ))}
        </div>
      </div>

      <BespokeOptionListEditors bespoke={bespoke} onChange={update} />
    </section>
  );
}
