'use client';

import React from 'react';
import { ParticipantsResult } from '../streaming.model';

export function LiveParticipantsPanel({
  participantState,
  onRefresh,
}: {
  participantState: ParticipantsResult;
  onRefresh: () => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-text-primary">Connected Session Roster</h2>
          <p className="text-[11px] text-text-muted">
            {participantState.connectedCount} online · {participantState.capacityBooked}/{participantState.capacityTotal} seats booked
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-text-secondary hover:bg-elevated"
        >
          Refresh Roster
        </button>
      </div>

      {participantState.participants.length === 0 ? (
        <p className="text-xs text-text-muted">No connected participants in this room yet.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {participantState.participants.map((p, idx) => (
            <span
              key={`${p.fullName}-${idx}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-subtle px-2.5 py-1 text-xs"
            >
              <span className="h-2 w-2 rounded-full bg-success" />
              <span className="font-semibold text-text-primary">{p.fullName}</span>
              <span className="rounded bg-elevated px-1.5 py-0.5 text-[10px] font-bold uppercase text-text-muted">
                {p.role}
              </span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
