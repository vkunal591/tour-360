'use client';

import React, { useState } from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import type { ControlledSelectOption } from './ControlledFields';

export function ControlledSwitch({
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-border bg-subtle/70 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-bold text-text-primary">{label}</p>
        {description && <p className="mt-0.5 text-[11px] text-text-muted">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'} disabled:opacity-50`}
      >
        <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
      </button>
    </div>
  );
}

export function ControlledSegmentedControl({
  label,
  value,
  options,
  helperText,
  onValueChange,
}: {
  label: string;
  value: string;
  options: ControlledSelectOption[];
  helperText?: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5 text-xs">
      <span className="block text-[11px] font-bold uppercase tracking-[0.05em] text-text-secondary">{label}</span>
      <div className="inline-flex w-full flex-wrap gap-1 rounded-xl border border-border bg-subtle p-1">
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onValueChange(opt.value)}
              className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                active ? 'bg-surface text-primary shadow-sm ring-1 ring-border' : 'text-text-muted hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
      {helperText && <span className="block text-[11px] text-text-muted">{helperText}</span>}
    </div>
  );
}

export function ControlledTagChips({
  label,
  value,
  placeholder = 'Type & press Enter...',
  helperText,
  onValueChange,
}: {
  label: string;
  value: string;
  placeholder?: string;
  helperText?: string;
  onValueChange: (commaSeparated: string) => void;
}) {
  const [draft, setDraft] = useState('');
  const chips = value.split(',').map((s) => s.trim()).filter(Boolean);

  const commit = (raw: string) => {
    const incoming = raw.split(',').map((s) => s.trim()).filter(Boolean);
    const merged = [...chips];
    for (const item of incoming) {
      if (!merged.includes(item)) merged.push(item);
    }
    if (merged.length !== chips.length) {
      onValueChange(merged.join(', '));
    }
    setDraft('');
  };

  return (
    <div className="space-y-1.5 text-xs">
      <span className="block text-[11px] font-bold uppercase tracking-[0.05em] text-text-secondary">{label}</span>
      <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-border bg-subtle px-2.5 py-2 focus-within:border-primary focus-within:bg-surface focus-within:ring-4 focus-within:ring-primary/10">
        {chips.map((chip) => (
          <span key={chip} className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary">
            {chip}
            <button
              type="button"
              onClick={() => onValueChange(chips.filter((c) => c !== chip).join(', '))}
              aria-label={`Remove ${chip}`}
              className="rounded hover:bg-primary/20"
            >
              <AppIcon name="x" size={11} />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => (e.target.value.includes(',') ? commit(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) { e.preventDefault(); commit(draft); }
            if (e.key === 'Backspace' && !draft && chips.length > 0) {
              onValueChange(chips.slice(0, -1).join(', '));
            }
          }}
          onBlur={() => { if (draft.trim()) commit(draft); }}
          placeholder={chips.length === 0 ? placeholder : 'Add...'}
          className="min-w-[110px] flex-1 bg-transparent px-1 py-0.5 text-[13px] text-text-primary outline-none placeholder:text-text-muted"
        />
      </div>
      {helperText && <span className="block text-[11px] text-text-muted">{helperText}</span>}
    </div>
  );
}
