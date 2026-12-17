'use client';

import React from 'react';
import { HotspotItem } from '../virtualTour.model';

interface ChatMessage {
  id: string;
  senderName: string;
  message: string;
}

interface VirtualTourChatPanelProps {
  hotspots: HotspotItem[];
  activeHotspotId: string | null;
  messages: ChatMessage[];
  chatText: string;
  onSelectHotspot: (hotspotId: string) => void;
  onChatTextChange: (val: string) => void;
  onSendChat: (e: React.FormEvent) => void;
}

export function VirtualTourChatPanel({
  hotspots,
  activeHotspotId,
  messages,
  chatText,
  onSelectHotspot,
  onChatTextChange,
  onSendChat,
}: VirtualTourChatPanelProps) {
  return (
    <div className="pointer-events-none absolute bottom-4 right-4 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
      <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
        {hotspots.map((spot) => (
          <button
            key={spot.id}
            type="button"
            onClick={() => onSelectHotspot(spot.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md ${
              activeHotspotId === spot.id
                ? 'bg-amber-500 text-slate-950'
                : 'border border-white/15 bg-black/60 text-slate-200 hover:bg-white/15'
            }`}
          >
            {spot.title}
          </button>
        ))}
      </div>

      <div className="pointer-events-auto rounded-2xl border border-white/15 bg-black/70 p-3 backdrop-blur-md">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Live Tour Q&amp;A
        </p>
        <div className="mb-2 max-h-28 space-y-1 overflow-y-auto text-xs">
          {messages.length === 0 ? (
            <p className="text-slate-400">Ask your live guide about landmarks in view.</p>
          ) : (
            messages.map((m) => (
              <div key={m.id}>
                <span className="font-semibold text-teal-300">{m.senderName}: </span>
                <span className="text-slate-100">{m.message}</span>
              </div>
            ))
          )}
        </div>
        <form onSubmit={onSendChat} className="flex gap-1.5">
          <input
            value={chatText}
            onChange={(e) => onChatTextChange(e.target.value)}
            placeholder="Send message..."
            className="flex-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-teal-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-teal-400"
          >
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
