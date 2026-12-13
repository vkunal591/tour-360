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
            className={`rounded-lg border border-border bg-canvas/40 p-3 ${
              f.fullWidth ? 'sm:col-span-2' : ''
            }`}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
              {f.label}
            </p>
            <div
              className={`mt-1 break-words text-xs font-medium text-text-primary ${
                f.mono ? 'font-mono' : ''
              }`}
            >
              {f.value ?? '—'}
            </div>
          </div>
        ))}
      </div>

      {rawData !== undefined && (
        <details className="rounded-lg border border-border bg-elevated/40 p-3 text-xs">
          <summary className="cursor-pointer font-semibold text-text-muted hover:text-text-primary">
            Raw Record Payload
          </summary>
          <pre className="mt-2 max-h-60 overflow-auto rounded-md bg-canvas p-3 font-mono text-[11px] text-text-secondary">
            {JSON.stringify(rawData, null, 2)}
          </pre>
        </details>
      )}
    </div>
  );
}
