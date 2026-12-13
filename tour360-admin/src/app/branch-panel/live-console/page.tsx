'use client';

import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface BranchSessionOption {
  id: string;
  sessionType: string;
  language: string;
  startAtUtc: string;
  capacityTotal: number;
  capacityBooked: number;
  status: string;
  tourPackage?: { id: string; title: string };
  destination?: { id: string; name: string };
  guide?: { id: string; fullName: string } | null;
}

interface StartSessionResult {
  tourSessionId: string;
  status: string;
  streamTopology: string;
  mediamtx: {
    streamPath: string;
    streamPublishKey: string;
    rtmpIngestUrl: string;
    srtIngestUrl: string;
    hlsPlaybackUrl: string;
  };
  livekit: {
    url: string;
    roomName: string;
    publisherToken: string;
  };
}

interface ParticipantsResult {
  sessionId: string;
  capacityTotal: number;
  capacityBooked: number;
  connectedCount: number;
  participants: Array<{ fullName: string; role: string }>;
}

export default function GuideLiveConsolePage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [sessionId, setSessionId] = useState('');
  const [broadcast, setBroadcast] = useState<StartSessionResult | null>(null);
  const [hotspotTitle, setHotspotTitle] = useState('Sheesh Mahal Arch');
  const [hotspotDescription, setHotspotDescription] = useState(
    'Observe the mirror work illuminated from the south courtyard.',
  );

  const { data: sessions = [], isLoading: loadingSessions } = useQuery({
    queryKey: ['branch', 'sessions'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchSessionOption[]>(ENDPOINTS.BRANCH.SESSIONS)).data,
  });

  useEffect(() => {
    if (!sessionId && sessions.length > 0) {
      setSessionId(sessions[0].id);
    }
  }, [sessions, sessionId]);

  const { data: participantState } = useQuery({
    queryKey: ['session', 'participants', sessionId],
    enabled: Boolean(accessToken && sessionId),
    refetchInterval: broadcast ? 10_000 : false,
    queryFn: async () =>
      (await apiClient.get<ParticipantsResult>(ENDPOINTS.SESSIONS.PARTICIPANTS(sessionId))).data,
  });

  const handleStart = async () => {
    if (!sessionId.trim()) {
      pushToast({ variant: 'warning', message: 'Select or enter a Tour Session UUID.' });
      return;
    }
    try {
      const res = await apiClient.post<StartSessionResult>(ENDPOINTS.SESSIONS.START(sessionId), {});
      setBroadcast(res.data);
      queryClient.invalidateQueries({ queryKey: ['branch', 'sessions'] });
      pushToast({ variant: 'success', message: 'Live dual-stream broadcast started.' });
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  const handleEnd = async () => {
    if (!sessionId.trim()) return;
    try {
      await apiClient.post(ENDPOINTS.SESSIONS.END(sessionId), {});
      setBroadcast(null);
      queryClient.invalidateQueries({ queryKey: ['branch', 'sessions'] });
      pushToast({ variant: 'success', message: 'Live session ended and participants notified.' });
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  const handleTriggerHotspot = async () => {
    if (!sessionId.trim()) return;
    try {
      await apiClient.post(`/api/v1/sessions/${sessionId}/hotspots/trigger`, {
        hotspotId: `hs-${Date.now()}`,
        title: hotspotTitle,
        description: hotspotDescription,
        pitch: 10,
        yaw: 150,
      });
      pushToast({ variant: 'success', message: `Spotlighted "${hotspotTitle}" to connected headsets.` });
    } catch (err) {
      pushToast({ variant: 'error', message: getErrorMessage(err) });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Guide Live Console (Decoupled MediaMTX + LiveKit)
        </h1>
        <p className="text-xs text-text-muted">
          360°/2D camera feeds publish directly to MediaMTX (HLS over Cloudflare CDN), while two-way voice runs independently on LiveKit WebRTC SFU.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Scheduled &amp; Live Branch Sessions
          </label>
          {participantState && (
            <span className="rounded-full bg-info-bg px-2.5 py-1 text-[11px] font-semibold text-info">
              Booked: {participantState.capacityBooked}/{participantState.capacityTotal} · Online:{' '}
              {participantState.connectedCount}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {sessions.length > 0 ? (
            <select
              aria-label="Select tour session"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="min-w-[280px] flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.tourPackage?.title ?? 'Session'} ·{' '}
                  {new Date(s.startAtUtc).toISOString().slice(0, 16).replace('T', ' ')} UTC ·{' '}
                  {s.status.toUpperCase()}
                </option>
              ))}
            </select>
          ) : (
            <input
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              placeholder={loadingSessions ? 'Loading sessions...' : 'Enter Tour Session UUID'}
              className="min-w-[280px] flex-1 rounded-lg border border-border bg-canvas/50 px-3 py-2 font-mono text-xs text-text-primary outline-none focus:border-primary"
            />
          )}

          <button
            type="button"
            onClick={handleStart}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover"
          >
            Start Live Session
          </button>
          <button
            type="button"
            onClick={handleEnd}
            className="rounded-lg border border-danger/40 px-4 py-2 text-xs font-semibold text-danger hover:bg-danger-bg"
          >
            End Live Session
          </button>
        </div>

        {sessions.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSessionId(s.id)}
                className={`rounded-lg border p-3 text-left text-xs transition ${
                  sessionId === s.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-canvas/40 hover:bg-elevated'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-text-primary">
                    {s.tourPackage?.title ?? 'Tour Session'}
                  </span>
                  <StatusBadge status={s.status} />
                </div>
                <p className="mt-1 font-mono text-[11px] text-text-muted">
                  {s.destination?.name ?? ''} · {s.capacityBooked}/{s.capacityTotal} seats
                </p>
              </button>
            ))}
          </div>
        )}
      </div>

      {broadcast && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-border bg-surface p-5 shadow-xs">
            <h2 className="text-sm font-bold text-text-primary">
              Stream 1: MediaMTX 360°/2D Video Ingest
            </h2>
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
            <h2 className="text-sm font-bold text-text-primary">
              Stream 2: LiveKit Interactive Voice Room
            </h2>
            <p className="text-xs text-text-muted">Room Name: {broadcast.livekit.roomName}</p>
            <p className="text-xs text-text-muted">Server URL: {broadcast.livekit.url}</p>
            <p className="text-xs text-text-muted">Publisher Token (Scoped HS256 JWT)</p>
            <code className="block break-all rounded-lg bg-elevated p-2 font-mono text-xs text-text-primary">
              {broadcast.livekit.publisherToken}
            </code>
          </div>
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-border bg-surface p-5 shadow-xs">
        <h2 className="text-sm font-bold text-text-primary">
          Trigger Live 360° Hotspot Spotlight
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={hotspotTitle}
            onChange={(e) => setHotspotTitle(e.target.value)}
            placeholder="Hotspot title"
            className="rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
          />
          <input
            value={hotspotDescription}
            onChange={(e) => setHotspotDescription(e.target.value)}
            placeholder="Hotspot description"
            className="rounded-lg border border-border bg-canvas/50 px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
          />
        </div>
        <button
          type="button"
          onClick={handleTriggerHotspot}
          className="rounded-lg bg-warning px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          Broadcast Hotspot to Connected Viewers
        </button>
      </div>
    </div>
  );
}
