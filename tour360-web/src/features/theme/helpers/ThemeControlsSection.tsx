'use client';

import React, { useMemo, useState } from 'react';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { ICON_CATALOG, STATUS_KEYS } from '../themeShowcaseData';

export function ThemeControlsSection({
  selectedPill,
  onSelectPill,
  onCopyToken,
  onNotifyCta,
}: {
  selectedPill: string;
  onSelectPill: (cat: string) => void;
  onCopyToken: (val: string, label: string) => void;
  onNotifyCta: () => void;
}) {
  const [iconQuery, setIconQuery] = useState('');
  const [loadingDemo, setLoadingDemo] = useState(false);

  const filteredIcons = useMemo(() => {
    const q = iconQuery.trim().toLowerCase();
    return q ? ICON_CATALOG.filter((n) => n.toLowerCase().includes(q)) : ICON_CATALOG;
  }, [iconQuery]);

  return (
    <section id="controls" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-primary">03 · Interactive Primitives</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">Buttons, Filter Pills, StatusBadges &amp; Icons</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6 rounded-3xl border border-border bg-surface p-6 shadow-sm">
          <div>
            <h3 className="text-sm font-extrabold text-text-primary">Button Variants</h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <AppButton icon="compass" onClick={onNotifyCta}>Explore 360° Now</AppButton>
              <button type="button" className="inline-flex items-center gap-2 rounded-full bg-primary-soft px-5 py-2.5 text-xs font-extrabold text-text-primary transition hover:border hover:border-primary"><AppIcon name="sparkles" size={15} className="text-primary" />Soft Mint Action</button>
              <AppButton variant="secondary">Outline Button</AppButton>
              <button type="button" className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-xs font-extrabold text-on-accent transition hover:opacity-90">Contrast Accent</button>
              <AppButton variant="secondary" loading={loadingDemo} loadingLabel="Syncing Hub..." onClick={() => { setLoadingDemo(true); setTimeout(() => setLoadingDemo(false), 1400); }}>Simulate Loading</AppButton>
              <AppButton variant="ghost" disabled>Disabled State</AppButton>
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-extrabold text-text-primary">Category Filter Pills</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {['All', 'Mountains', 'Sea & Islands', 'Heritage 360°', 'Artisan Crafts'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectPill(cat)}
                  className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${selectedPill === cat ? 'bg-primary text-on-primary shadow-sm' : 'border border-border bg-elevated text-text-secondary hover:border-primary hover:text-primary'}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <h3 className="text-sm font-extrabold text-text-primary">Workflow StatusBadge Matrix</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUS_KEYS.map((status) => <StatusBadge key={status} status={status} />)}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-text-primary">AppIcon Set ({filteredIcons.length})</h3>
              <p className="text-xs text-text-muted">Unified Lucide icon wrappers</p>
            </div>
            <input type="search" value={iconQuery} onChange={(e) => setIconQuery(e.target.value)} placeholder="Filter icons..." className="w-44 rounded-xl border border-border bg-canvas px-3 py-1.5 text-xs text-text-primary outline-none transition focus:border-primary" />
          </div>

          <div className="mt-4 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-6">
            {filteredIcons.map((name) => (
              <button key={name} type="button" onClick={() => onCopyToken(name, 'Icon Name')} className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-elevated p-2.5 text-text-secondary transition hover:border-primary hover:bg-primary-soft hover:text-primary">
                <AppIcon name={name} size={18} />
                <span className="w-full truncate text-center font-mono text-[10px]">{name}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
