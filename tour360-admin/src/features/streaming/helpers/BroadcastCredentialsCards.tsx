'use client';

import React, { useState } from 'react';
import type { StartSessionResult } from '../streaming.model';

function CopyCodeRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-text-muted">{label}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="rounded border border-border px-2 py-0.5 text-[10px] font-bold text-primary hover:bg-primary/10"
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
        {value}
      </code>
    </div>
  );
}

export function BroadcastCredentialsCards({ broadcast }: { broadcast: StartSessionResult }) {
  const [showPreview, setShowPreview] = useState(false);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-text-primary">Stream 1: MediaMTX 360°/2D Video Ingest</h2>
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-text-secondary hover:bg-elevated"
          >
            {showPreview ? 'Hide HLS Preview' : 'Preview HLS'}
          </button>
        </div>
        <CopyCodeRow label="RTMP Ingest URL (OBS / 360° Camera)" value={broadcast.mediamtx.rtmpIngestUrl} />
        <CopyCodeRow label="SRT Ingest URL (Low-Latency Mobile Encoder)" value={broadcast.mediamtx.srtIngestUrl} />
        <CopyCodeRow label="CDN HLS Playback URL" value={broadcast.mediamtx.hlsPlaybackUrl} />
        {showPreview && (
          <video
            controls
            muted
            playsInline
            src={broadcast.mediamtx.hlsPlaybackUrl}
            className="mt-2 aspect-video w-full rounded-lg border border-border bg-black"
          />
        )}
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <h2 className="text-sm font-bold text-text-primary">Stream 2: LiveKit Interactive Voice Room</h2>
        <CopyCodeRow label="Room Name" value={broadcast.livekit.roomName} />
        <CopyCodeRow label="Server URL" value={broadcast.livekit.url} />
        <CopyCodeRow label="Publisher Token (Scoped HS256 JWT)" value={broadcast.livekit.publisherToken} />
      </div>
    </div>
  );
}
