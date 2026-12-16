'use client';

import React from 'react';
import type { StartSessionResult } from '../streaming.model';

export function BroadcastCredentialsCards({ broadcast }: { broadcast: StartSessionResult }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-2 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <h2 className="text-sm font-bold text-text-primary">Stream 1: MediaMTX 360°/2D Video Ingest</h2>
        <p className="text-xs text-text-muted">RTMP Ingest URL (OBS / 360° Camera)</p>
        <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
          {broadcast.mediamtx.rtmpIngestUrl}
        </code>
        <p className="text-xs text-text-muted">SRT Ingest URL (Low-Latency Mobile Encoder)</p>
        <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
          {broadcast.mediamtx.srtIngestUrl}
        </code>
        <p className="text-xs text-text-muted">CDN HLS Playback URL</p>
        <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
          {broadcast.mediamtx.hlsPlaybackUrl}
        </code>
      </div>

      <div className="space-y-2 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <h2 className="text-sm font-bold text-text-primary">Stream 2: LiveKit Interactive Voice Room</h2>
        <p className="text-xs text-text-muted">Room Name: {broadcast.livekit.roomName}</p>
        <p className="text-xs text-text-muted">Server URL: {broadcast.livekit.url}</p>
        <p className="text-xs text-text-muted">Publisher Token (Scoped HS256 JWT)</p>
        <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
          {broadcast.livekit.publisherToken}
        </code>
      </div>
    </div>
  );
}
