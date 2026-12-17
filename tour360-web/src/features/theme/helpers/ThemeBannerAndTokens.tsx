'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { BRAND_SWATCHES, SURFACE_SWATCHES } from '../themeShowcaseData';

const NAV_ITEMS = [
  { id: 'tokens', label: '1. Color Tokens' },
  { id: 'typography', label: '2. Typography' },
  { id: 'controls', label: '3. Buttons & Icons' },
  { id: 'forms', label: '4. Forms & Inputs' },
  { id: 'feedback', label: '5. Toasts & Modals' },
  { id: 'cards', label: '6. Cards & Media' },
  { id: 'charts', label: '7. Charts & KPI' },
  { id: 'table', label: '8. Data Table' },
];

export function ThemeBannerSection({
  theme,
  onSetTheme,
}: {
  theme?: string;
  onSetTheme: (next: 'light' | 'dark') => void;
}) {
  return (
    <section className="border-b border-border bg-elevated">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-on-primary shadow-sm">
              <span className="h-2 w-2 rounded-full bg-on-primary" />
              Tour360 Design System · Primary #00B218
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary sm:text-5xl">
              Emerald Nature UI &amp; Component Showcase
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
              Every Tour360 color token, button, form input, badge, modal, toast, card, SVG chart, and interactive data table rendered live with the{' '}
              <code className="rounded bg-primary-soft px-1.5 py-0.5 font-mono text-xs font-bold text-text-primary">#00B218</code> primary theme across Light &amp; Dark modes.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-bold uppercase tracking-wider text-text-muted">Live Surface Preview</span>
              <span className="rounded-full bg-primary-soft px-2.5 py-0.5 font-mono text-[11px] font-bold text-text-primary">#00B218</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {(['light', 'dark'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onSetTheme(m)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                    (m === 'dark' ? theme === 'dark' : theme !== 'dark') ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-canvas text-text-secondary hover:border-primary'
                  }`}
                >
                  <AppIcon name={m === 'light' ? 'sun' : 'moon'} size={14} />
                  {m === 'light' ? 'Light Mode' : 'Dark Mode'}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
              <ThemeSwitcher />
              <LanguageSwitcher />
              <CurrencySwitcher />
              <Link href="/" className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                <span>Home</span><AppIcon name="arrowRight" size={13} />
              </Link>
            </div>
          </div>
        </div>

        <nav aria-label="Theme showcase sections" className="mt-7 flex items-center gap-2 overflow-x-auto pb-1">
          {NAV_ITEMS.map((item) => (
            <a key={item.id} href={`#${item.id}`} className="shrink-0 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-bold text-text-secondary transition hover:border-primary hover:text-primary">
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

export function ThemeTokensAndTypography({ onCopyToken }: { onCopyToken: (value: string, label: string) => void }) {
  return (
    <>
      <section id="tokens" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest text-primary">01 · Palette Architecture</p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">Brand, Surface &amp; Semantic Tokens</h2>
          </div>
          <p className="text-xs text-text-muted">Click any swatch card to copy its hex value</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BRAND_SWATCHES.map((swatch) => (
            <button key={swatch.token} type="button" onClick={() => onCopyToken(swatch.lightHex, swatch.name)} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-surface text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary">
              <div className={`flex h-20 w-full items-end justify-between p-4 ${swatch.previewCls}`}>
                <span className={`font-mono text-xs font-bold ${swatch.textCls ?? 'text-text-primary'}`}>{swatch.token}</span>
                <span className={`rounded-full bg-black/15 px-2.5 py-0.5 font-mono text-[11px] font-bold ${swatch.textCls ?? 'text-text-primary'}`}>{swatch.lightHex}</span>
              </div>
              <div className="space-y-1 p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-text-primary">{swatch.name}</h3>
                  <span className="font-mono text-[11px] text-text-muted">Dark: {swatch.darkHex}</span>
                </div>
                <p className="text-xs text-text-secondary">{swatch.usage}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SURFACE_SWATCHES.map((swatch) => (
            <div key={swatch.token} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
              <div className={`mb-3 h-12 w-full rounded-xl ${swatch.previewCls}`} />
              <p className="text-xs font-extrabold text-text-primary">{swatch.name}</p>
              <p className="mt-0.5 font-mono text-[11px] text-text-muted">{swatch.lightHex} · Dark {swatch.darkHex}</p>
              <p className="mt-1 text-[11px] text-text-secondary">{swatch.usage}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="typography" className="scroll-mt-24 space-y-6">
        <SectionHeading watermark="EMERALD" title="SectionHeading & Typography Scale" subtitle="Display watermarks paired with crisp emerald-anchored headings, body hierarchy, and monospace tabular numerals." />
        <div className="grid gap-6 rounded-3xl border border-border bg-surface p-6 shadow-sm lg:grid-cols-2">
          <div className="space-y-5">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase text-primary">Display Headline · font-display font-extrabold</span>
              <p className="mt-1 font-display text-4xl font-extrabold tracking-tight text-text-primary">Explore Living Worlds in 360°</p>
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase text-primary">Section H2 · 28px Bold</span>
              <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-text-primary">Handcrafted Local Keepsakes Linked to Every Place</h3>
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase text-primary">Body Copy · 14px–16px</span>
              <p className="mt-1 text-sm leading-relaxed text-text-secondary">Step inside sunrise heritage courtyards, misty bamboo groves, and coastal lagoons guided live by verified local historians — then bring home regional artisan goods.</p>
            </div>
          </div>
          <div className="space-y-4 rounded-2xl border border-border bg-elevated p-5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-text-muted">Numeric, Code &amp; Contrast Pairings</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-surface p-3.5"><p className="text-[11px] font-semibold text-text-muted">Tabular Numerals</p><p className="mt-1 font-mono text-2xl font-extrabold text-text-primary tabular-nums">$1,248.50</p></div>
              <div className="rounded-xl border border-border bg-surface p-3.5"><p className="text-[11px] font-semibold text-text-muted">Live Viewer Metric</p><p className="mt-1 font-mono text-2xl font-extrabold text-primary tabular-nums">98.4% HD</p></div>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-xl bg-primary p-4 text-on-primary">
              <AppIcon name="shieldCheck" size={20} />
              <div><p className="text-xs font-extrabold">White Ink Contrast (#FFFFFF on #00B218)</p><p className="text-[11px] opacity-95">Crisp white text and icons across #00B218 buttons, pills, and map pins.</p></div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
