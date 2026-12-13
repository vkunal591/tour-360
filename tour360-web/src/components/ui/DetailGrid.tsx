'use client';

import React from 'react';

export interface DetailField {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  fullWidth?: boolean;
}

export function DetailGrid({
  fields,
  rawData,
}: {
  fields: DetailField[];
  rawData?: unknown;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <div
            key={f.label}
            className={`rounded-xl border border-border bg-canvas/50 p-3 ${
              f.fullWidth ? 'sm:col-span-2' : ''
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              {f.label}
            </p>
            <div
              className={`mt-1 text-sm font-medium text-text-primary ${
                f.mono ? 'font-mono text-xs break-all' : ''
              }`}
            >
              {f.value ?? '—'}
            </div>
          </div>
        ))}
      </div>

      {rawData !== undefined && (
        <details className="rounded-xl border border-border bg-elevated/40 p-3">
          <summary className="cursor-pointer text-xs font-semibold text-text-secondary hover:text-primary">
            Inspect Full Snapshot Payload
          </summary>
          <pre className="mt-2 max-h-56 overflow-auto rounded-lg bg-canvas p-3 text-[11px] text-text-secondary">
            {JSON.stringify(rawData, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
