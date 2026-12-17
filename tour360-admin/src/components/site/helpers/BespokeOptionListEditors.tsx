'use client';

import React, { useState } from 'react';
import type { BespokeFormConfig } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';

const inputCls =
  'rounded-lg border border-border bg-canvas px-2.5 py-1.5 text-xs text-text-primary outline-none focus:border-primary';

const slugId = (val: string, prefix: string) =>
  val.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || `${prefix}_${Date.now().toString(36)}`;

export function BespokeOptionListEditors({
  bespoke,
  onChange,
}: {
  bespoke: BespokeFormConfig;
  onChange: (patch: Partial<BespokeFormConfig>) => void;
}) {
  const [newWinLabel, setNewWinLabel] = useState('');
  const [newWinUtc, setNewWinUtc] = useState('09:00');
  const [newPaceLabel, setNewPaceLabel] = useState('');
  const [newActLabel, setNewActLabel] = useState('');
  const [newActExtra, setNewActExtra] = useState(15000);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">Start Time Windows</h3>
        <div className="mt-3 space-y-2">
          {bespoke.timeWindows.map((w, idx) => (
            <div key={w.id} className="flex flex-wrap items-center gap-2">
              <input type="checkbox" checked={w.enabled} onChange={(e) => onChange({ timeWindows: bespoke.timeWindows.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)) })} className="h-4 w-4 accent-primary" />
              <input className={`${inputCls} min-w-[140px] flex-1`} value={w.label} onChange={(e) => onChange({ timeWindows: bespoke.timeWindows.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} />
              <input className={`${inputCls} w-24 font-mono`} value={w.startTimeUtc} onChange={(e) => onChange({ timeWindows: bespoke.timeWindows.map((x, i) => (i === idx ? { ...x, startTimeUtc: e.target.value } : x)) })} />
              <button type="button" disabled={bespoke.timeWindows.length <= 1} onClick={() => onChange({ timeWindows: bespoke.timeWindows.filter((_, i) => i !== idx) })} className="rounded-lg border border-border p-1.5 text-danger disabled:opacity-30"><AppIcon name="trash" size={13} /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input placeholder="Window label (e.g. 14:00 Afternoon)" className={`${inputCls} flex-1`} value={newWinLabel} onChange={(e) => setNewWinLabel(e.target.value)} />
          <input placeholder="09:00" className={`${inputCls} w-24 font-mono`} value={newWinUtc} onChange={(e) => setNewWinUtc(e.target.value)} />
          <button type="button" onClick={() => { if (!newWinLabel.trim()) return; onChange({ timeWindows: [...bespoke.timeWindows, { id: slugId(newWinLabel, 'win'), label: newWinLabel.trim(), startTimeUtc: /^\d{2}:\d{2}$/.test(newWinUtc) ? newWinUtc : '09:00', enabled: true }] }); setNewWinLabel(''); }} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white">Add window</button>
        </div>
      </div>

      <div className="rounded-xl border border-border p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">Camera &amp; Pacing Styles</h3>
        <div className="mt-3 space-y-2">
          {bespoke.pacingStyles.map((p, idx) => (
            <div key={p.id} className="flex flex-wrap items-center gap-2">
              <input type="checkbox" checked={p.enabled} onChange={(e) => onChange({ pacingStyles: bespoke.pacingStyles.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)) })} className="h-4 w-4 accent-primary" />
              <input className={`${inputCls} flex-1`} value={p.label} onChange={(e) => onChange({ pacingStyles: bespoke.pacingStyles.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} />
              <button type="button" disabled={bespoke.pacingStyles.length <= 1} onClick={() => onChange({ pacingStyles: bespoke.pacingStyles.filter((_, i) => i !== idx) })} className="rounded-lg border border-border p-1.5 text-danger disabled:opacity-30"><AppIcon name="trash" size={13} /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <input placeholder="New pacing style..." className={`${inputCls} flex-1`} value={newPaceLabel} onChange={(e) => setNewPaceLabel(e.target.value)} />
          <button type="button" onClick={() => { if (!newPaceLabel.trim()) return; onChange({ pacingStyles: [...bespoke.pacingStyles, { id: slugId(newPaceLabel, 'pace'), label: newPaceLabel.trim(), enabled: true }] }); setNewPaceLabel(''); }} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white">Add pacing</button>
        </div>
      </div>

      <div className="rounded-xl border border-border p-4">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-secondary">Custom Activity Focus Chips (Extra Minor Units)</h3>
        <div className="mt-3 space-y-2">
          {bespoke.customActivityOptions.map((opt, idx) => (
            <div key={opt.id} className="flex flex-wrap items-center gap-2">
              <input type="checkbox" checked={opt.enabled} onChange={(e) => onChange({ customActivityOptions: bespoke.customActivityOptions.map((x, i) => (i === idx ? { ...x, enabled: e.target.checked } : x)) })} className="h-4 w-4 accent-primary" />
              <input className={`${inputCls} min-w-[160px] flex-1`} value={opt.label} onChange={(e) => onChange({ customActivityOptions: bespoke.customActivityOptions.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)) })} />
              <input type="number" min={0} className={`${inputCls} w-28 font-mono`} value={opt.extraMinor} onChange={(e) => onChange({ customActivityOptions: bespoke.customActivityOptions.map((x, i) => (i === idx ? { ...x, extraMinor: Math.max(0, Number(e.target.value) || 0) } : x)) })} />
              <button type="button" onClick={() => onChange({ customActivityOptions: bespoke.customActivityOptions.filter((_, i) => i !== idx) })} className="rounded-lg border border-border p-1.5 text-danger"><AppIcon name="trash" size={13} /></button>
            </div>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <input placeholder="Option label (e.g. Manuscript Vault Q&A)" className={`${inputCls} flex-1`} value={newActLabel} onChange={(e) => setNewActLabel(e.target.value)} />
          <input type="number" min={0} className={`${inputCls} w-28 font-mono`} value={newActExtra} onChange={(e) => setNewActExtra(Math.max(0, Number(e.target.value) || 0))} />
          <button type="button" onClick={() => { if (!newActLabel.trim()) return; onChange({ customActivityOptions: [...bespoke.customActivityOptions, { id: slugId(newActLabel, 'opt'), label: newActLabel.trim(), extraMinor: newActExtra, enabled: true }] }); setNewActLabel(''); }} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-white">Add option</button>
        </div>
      </div>
    </div>
  );
}
