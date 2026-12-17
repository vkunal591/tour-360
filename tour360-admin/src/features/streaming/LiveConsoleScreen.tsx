'use client';

import React, { useEffect, useState } from 'react';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useToastMutation } from '@/core/hooks/useToastMutation';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';
import { useLiveConsoleQueries } from './streaming.api';
import type { StartSessionResult } from './streaming.model';
import { BroadcastCredentialsCards } from './helpers/BroadcastCredentialsCards';
import { HotspotSpotlightCard } from './helpers/HotspotSpotlightCard';
import { LiveParticipantsPanel } from './helpers/LiveParticipantsPanel';

export function LiveConsoleScreen() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const { getErrorMessage } = useAppTranslation();
  const pushToast = useToastStore((s) => s.pushToast);

  const [sessionId, setSessionId] = useState('');
  const [broadcast, setBroadcast] = useState<StartSessionResult | null>(null);
  const [confirmEndOpen, setConfirmEndOpen] = useState(false);
  const [hotspotTitle, setHotspotTitle] = useState('Sheesh Mahal Arch');
  const [hotspotDescription, setHotspotDescription] = useState('Observe the mirror work illuminated from the south courtyard.');
  const [hotspotAngles, setHotspotAngles] = useState({ pitch: 10, yaw: 150 });

  const { sessions, loadingSessions, sessionsError, refetchSessions, participantState, refetchParticipants } =
    useLiveConsoleQueries(accessToken, sessionId, Boolean(broadcast));

  useEffect(() => {
    if (!sessionId && sessions.length > 0) setSessionId(sessions[0].id);
  }, [sessions, sessionId]);

  const startMutation = useToastMutation({
    mutationFn: async () => (await apiClient.post<StartSessionResult>(ENDPOINTS.SESSIONS.START(sessionId), {})).data,
    invalidateKeys: [['branch', 'sessions']],
    successMessage: 'Live dual-stream broadcast started.',
    onSuccess: (data) => setBroadcast(data),
  });

  const endMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.SESSIONS.END(sessionId), {}),
    invalidateKeys: [['branch', 'sessions']],
    successMessage: 'Live session ended and participants notified.',
    onSuccess: () => { setConfirmEndOpen(false); setBroadcast(null); },
  });

  const hotspotMutation = useToastMutation({
    mutationFn: () => apiClient.post(ENDPOINTS.SESSIONS.HOTSPOT_TRIGGER(sessionId), {
      hotspotId: `hs-${Date.now()}`, title: hotspotTitle.trim(), description: hotspotDescription.trim(),
      pitch: hotspotAngles.pitch, yaw: hotspotAngles.yaw,
    }),
    onSuccess: () => pushToast({ variant: 'success', message: `Spotlighted "${hotspotTitle.trim()}" to connected headsets.` }),
  });

  const handleSelectSession = (nextId: string) => {
    if (nextId !== sessionId) setBroadcast(null);
    setSessionId(nextId);
  };

  const handleStart = () => {
    if (!sessionId.trim()) { pushToast({ variant: 'warning', message: 'Select or enter a Tour Session UUID.' }); return; }
    startMutation.mutate();
  };

  const handleTriggerHotspot = () => {
    if (!sessionId.trim()) { pushToast({ variant: 'warning', message: 'Select a Tour Session first.' }); return; }
    if (!hotspotTitle.trim()) { pushToast({ variant: 'warning', message: 'Hotspot title is required.' }); return; }
    hotspotMutation.mutate();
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

      <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-xs">
        {sessionsError && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
            <span>{getErrorMessage(sessionsError)}</span>
            <button type="button" onClick={() => void refetchSessions()} className="font-bold underline">Retry</button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold uppercase tracking-wider text-text-muted">
            Scheduled &amp; Live Branch Sessions
          </label>
          <div className="flex items-center gap-2">
            {participantState && (
              <span className="rounded-full bg-info-bg px-2.5 py-1 text-[11px] font-semibold text-info">
                Booked: {participantState.capacityBooked}/{participantState.capacityTotal} · Online: {participantState.connectedCount}
              </span>
            )}
            <button type="button" onClick={() => void refetchSessions()} className="rounded-lg border border-border px-2.5 py-1 text-[11px] font-semibold text-text-secondary hover:bg-elevated">
              Refresh Sessions
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {sessions.length > 0 ? (
            <select
              aria-label="Select tour session"
              value={sessionId}
              onChange={(e) => handleSelectSession(e.target.value)}
              className="min-w-[280px] flex-1 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-primary outline-none focus:border-primary"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.tourPackage?.title ?? 'Session'} · {new Date(s.startAtUtc).toISOString().slice(0, 16).replace('T', ' ')} UTC · {s.status.toUpperCase()}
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

          <button type="button" disabled={startMutation.isPending} onClick={handleStart} className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-primary-hover disabled:opacity-50">
            Start Live Session
          </button>
          <button type="button" disabled={!sessionId.trim() || endMutation.isPending} onClick={() => setConfirmEndOpen(true)} className="rounded-lg border border-danger/40 px-4 py-2 text-xs font-semibold text-danger hover:bg-danger-bg disabled:opacity-50">
            End Live Session
          </button>
        </div>

        {sessions.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.slice(0, 6).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => handleSelectSession(s.id)}
                className={`rounded-lg border p-3 text-left text-xs transition ${sessionId === s.id ? 'border-primary bg-primary/10' : 'border-border bg-canvas/40 hover:bg-elevated'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold text-text-primary">{s.tourPackage?.title ?? 'Tour Session'}</span>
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

      {broadcast && <BroadcastCredentialsCards broadcast={broadcast} />}
      {participantState && <LiveParticipantsPanel participantState={participantState} onRefresh={() => { void refetchParticipants(); }} />}

      <HotspotSpotlightCard
        title={hotspotTitle} description={hotspotDescription} pitch={hotspotAngles.pitch} yaw={hotspotAngles.yaw}
        disabled={!sessionId.trim() || !hotspotTitle.trim()} isPending={hotspotMutation.isPending}
        onChangeTitle={setHotspotTitle} onChangeDescription={setHotspotDescription}
        onChangeAngles={(pitch, yaw) => setHotspotAngles({ pitch, yaw })} onTrigger={handleTriggerHotspot}
      />

      <ConfirmDialog
        open={confirmEndOpen} onClose={() => setConfirmEndOpen(false)} onConfirm={() => endMutation.mutate()}
        title="End Live Broadcast Session" description="Disconnect active headsets and mark this tour session as completed?"
        confirmLabel="End Session" variant="danger" isPending={endMutation.isPending}
      />
    </div>
  );
}
