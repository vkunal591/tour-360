'use client';

import React from 'react';
import { TicketMessage } from '../support.model';

export function TicketMessagesExtras({ messages }: { messages?: TicketMessage[] }) {
  if (!messages || messages.length === 0) return null;

  return (
    <div className="space-y-2.5 rounded-2xl border border-border bg-elevated/50 p-4">
      <p className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
        Conversation History
      </p>
      <div className="space-y-2">
        {messages.map((msg, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-surface p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold uppercase text-primary">{msg.sender}</span>
              {msg.at && <span className="font-mono text-[10px] text-text-muted">{msg.at}</span>}
            </div>
            <p className="mt-1 text-text-secondary">{msg.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
