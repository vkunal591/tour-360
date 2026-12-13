'use client';

import React from 'react';
import {
  DEFAULT_HOMEPAGE_SECTIONS,
  type HomepageSectionConfig,
} from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';

interface HomepageSectionsManagerProps {
  sections: HomepageSectionConfig[];
  onChange: (next: HomepageSectionConfig[]) => void;
}

export function HomepageSectionsManager({
  sections,
  onChange,
}: HomepageSectionsManagerProps) {
  const ordered = [...sections].sort((a, b) => a.order - b.order);

  const updateSection = (id: string, patch: Partial<HomepageSectionConfig>) => {
    onChange(
      ordered.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)),
    );
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= ordered.length) return;
    const copy = [...ordered];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((item, idx) => ({ ...item, order: idx + 1 })));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-elevated p-4">
        <div>
          <h3 className="text-sm font-extrabold text-text-primary">
            Homepage Sections &amp; Ordering
          </h3>
          <p className="text-xs text-text-muted">
            Enable/disable any homepage band, reorder sections, and edit watermarks, titles, and
            item limits. Save Site Settings to publish live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_HOMEPAGE_SECTIONS)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 py-2 text-xs font-bold text-text-secondary transition hover:border-primary hover:text-primary"
        >
          <AppIcon name="rotateCcw" size={14} />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="space-y-3">
        {ordered.map((sec, idx) => (
          <div
            key={sec.id}
            className="rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-extrabold text-primary">
                  {idx + 1}
                </span>
                <div>
                  <p className="text-sm font-extrabold text-text-primary">{sec.label}</p>
                  <p className="font-mono text-[10px] text-text-muted">id: {sec.id}</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  title="Move Up"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-40"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === ordered.length - 1}
                  title="Move Down"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:border-primary hover:text-primary disabled:opacity-40"
                >
                  ↓
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sec.enabled}
                  onClick={() => updateSection(sec.id, { enabled: !sec.enabled })}
                  className={`relative h-6 w-11 rounded-full p-1 transition ${
                    sec.enabled ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                >
                  <span
                    className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${
                      sec.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-text-muted">
                  Watermark
                </label>
                <input
                  type="text"
                  value={sec.watermark}
                  onChange={(e) => updateSection(sec.id, { watermark: e.target.value })}
                  className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-text-muted">
                  Section Title
                </label>
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                  className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-text-muted">
                  Subtitle
                </label>
                <input
                  type="text"
                  value={sec.subtitle}
                  onChange={(e) => updateSection(sec.id, { subtitle: e.target.value })}
                  className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase text-text-muted">
                  Max Items (Optional)
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={sec.maxItems ?? ''}
                  placeholder="Default"
                  onChange={(e) =>
                    updateSection(sec.id, {
                      maxItems: e.target.value ? Number(e.target.value) : undefined,
                    })
                  }
                  className="w-full rounded-xl border border-border bg-canvas px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
