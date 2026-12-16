'use client';

import React, { useState } from 'react';
import { AppIcon } from './AppIcon';

export interface DetailField {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  fullWidth?: boolean;
  copyText?: string;
}

export function DetailGrid({
  fields,
  rawData,
}: {
  fields: DetailField[];
  rawData?: unknown;
}) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, text: string) => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => {
          const copyable = f.copyText ?? (f.mono && typeof f.value === 'string' ? f.value : undefined);
          return (
            <div
              key={f.label}
              className={`group rounded-2xl border border-border bg-canvas/70 p-3.5 transition hover:border-primary/40 ${
                f.fullWidth ? 'sm:col-span-2' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] font-bold uppercase tracking-[0.07em] text-text-muted">{f.label}</p>
                {copyable && (
                  <button
                    type="button"
                    onClick={() => handleCopy(f.label, copyable)}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-bold text-primary opacity-0 transition hover:bg-primary-soft group-hover:opacity-100"
                  >
                    {copiedKey === f.label ? 'Copied' : 'Copy'}
                  </button>
                )}
              </div>
              <div className={`mt-1.5 text-sm font-semibold text-text-primary ${f.mono ? 'break-all font-mono text-xs' : ''}`}>
                {f.value ?? '—'}
              </div>
            </div>
          );
        })}
      </div>

      {rawData !== undefined && (
        <details className="overflow-hidden rounded-2xl border border-border bg-elevated/40">
          <summary className="flex cursor-pointer items-center justify-between px-4 py-3 text-xs font-bold text-text-secondary hover:text-primary">
            <span className="inline-flex items-center gap-2">
              <AppIcon name="sliders" size={13} className="text-primary" />
              <span>Inspect Full Snapshot Payload</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                handleCopy('__raw__', JSON.stringify(rawData, null, 2));
              }}
              className="rounded-lg border border-border bg-surface px-2 py-0.5 text-[10px] font-bold text-text-secondary hover:border-primary hover:text-primary"
            >
              {copiedKey === '__raw__' ? 'Copied' : 'Copy JSON'}
            </button>
          </summary>
          <pre className="max-h-56 overflow-auto border-t border-border bg-canvas p-3.5 font-mono text-[11px] text-text-secondary">
            {JSON.stringify(rawData, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
