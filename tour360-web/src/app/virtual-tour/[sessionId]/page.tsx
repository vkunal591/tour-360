'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RemoteTrack, Room, RoomEvent, Track } from 'livekit-client';
import { io, Socket } from 'socket.io-client';
import { CurrencyCode, ENDPOINTS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { SiteFeatureGate } from '@/components/site/SiteFeatureGate';
import { HotspotItem, WebXR360Player } from '@/components/vr/WebXR360Player';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useLiveSessionStore } from '@/store/useLiveSessionStore';
import { useToastStore } from '@/store/useToastStore';

interface JoinSessionResponse {
  tourSessionId: string;
  status: string;
  streamTopology: 'dual_stream' | 'webrtc_only' | 'bridged';
  stereoLayout: 'mono' | 'top_bottom' | 'side_by_side';
  hlsPlaybackUrl: string | null;
  livekit: {
    url: string;
    roomName: string;
    subscriberToken: string;
  };
  socketNamespace: string;
  hotspots: HotspotItem[];
  tourPackage?: { title: string };
}

const DEMO_HOTSPOTS: HotspotItem[] = [
  {
    id: 'hs-sheesh-mahal',
    pitch: 8,
    yaw: 165,
    title: 'Sheesh Mahal (Hall of Mirrors)',
    description: 'Convex glass mosaic panels reflect a single candle across the vaulted ceiling.',
    historicalFact: 'Commissioned in 1627 under Mirza Raja Jai Singh I.',
  },
  {
    id: 'hs-ganesh-pol',
    pitch: -4,
    yaw: 245,
    title: 'Ganesh Pol Courtyard',
    description: 'Frescoed gateway connecting private royal apartments with the public Diwan-i-Aam.',
    historicalFact: 'Painted using natural vegetable and mineral pigments.',
  },
];

function VirtualTourPlayerContent() {
  const params = useParams<{ sessionId: string }>();
  const { t, formatPrice } = useAppTranslation();
  const { data: siteConfig } = usePublicSiteConfig();
  const features = siteConfig?.features;
  const accessToken = useAuthStore((s) => s.accessToken);
  const addItem = useCartStore((s) => s.addItem);
  const pushToast = useToastStore((s) => s.pushToast);

  const { data: placeProducts = [] } = useQuery({
    queryKey: ['vr', 'linked-products'],
    enabled: features?.marketplace === true,
    queryFn: async () =>
      (
        await apiClient.get<
          Array<{
            id: string;
            sku: string;
            title: string;
            basePriceMinor: number;
            baseCurrency: CurrencyCode;
            destination?: { name: string };
          }>
        >(ENDPOINTS.MARKETPLACE.PRODUCTS, { skipAuth: true })
      ).data,
  });

  const {
    topology,
    hlsUrl,
    livekitToken,
    isMicMuted,
    isVrActive,
    activeHotspotId,
    messages,
    setSessionConnection,
    toggleMic,
    setVrActive,
    setActiveHotspot,
    appendMessage,
  } = useLiveSessionStore();

  const destinationSlugHint =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('destination') ?? ''
      : '';
  const activeLinkedCraft =
    placeProducts.find((p) => {
      const low = (p.destination?.name ?? '').toLowerCase();
      return destinationSlugHint && low && destinationSlugHint.toLowerCase().includes(low.split(' ')[0]);
    }) ?? placeProducts[0];

  const [stereoLayout, setStereoLayout] = useState<'mono' | 'top_bottom' | 'side_by_side'>('mono');
  const [hotspots, setHotspots] = useState<HotspotItem[]>(DEMO_HOTSPOTS);
  const [participantCount, setParticipantCount] = useState(1);
  const [chatText, setChatText] = useState('');
  const [vrHandoffUrl, setVrHandoffUrl] = useState<string | null>(null);
  const [livekitConnected, setLivekitConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const livekitRoomRef = useRef<Room | null>(null);
  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const handoffCode =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('handoff') ?? undefined
        : undefined;

    if (!accessToken) {
      setSessionConnection({
        sessionId: params.sessionId,
        topology: 'dual_stream',
        hlsUrl: null,
        livekitToken: null,
      });
      return;
    }

    apiClient
      .post<JoinSessionResponse>(ENDPOINTS.SESSIONS.JOIN(params.sessionId), {
        handoffCode,
      })
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        setSessionConnection({
          sessionId: data.tourSessionId,
          topology: data.streamTopology,
          hlsUrl: data.hlsPlaybackUrl,
          livekitToken: data.livekit.subscriberToken,
        });
        setStereoLayout(data.stereoLayout ?? 'mono');
        if (data.hotspots && data.hotspots.length > 0) {
          setHotspots(data.hotspots);
        }

        if (data.livekit?.url && data.livekit?.subscriberToken) {
          const room = new Room({ adaptiveStream: true, dynacast: true });
          livekitRoomRef.current = room;

          room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
            if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
              const el = track.attach();
              audioContainerRef.current.appendChild(el);
            }
          });
          room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
            track.detach().forEach((el) => el.remove());
          });
          room.on(RoomEvent.Disconnected, () => {
            setLivekitConnected(false);
          });

          room
            .connect(data.livekit.url, data.livekit.subscriberToken)
            .then(() => {
              if (!cancelled) setLivekitConnected(true);
            })
            .catch(() => {
              if (!cancelled) setLivekitConnected(false);
            });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSessionConnection({
            sessionId: params.sessionId,
            topology: 'dual_stream',
            hlsUrl: null,
            livekitToken: null,
          });
        }
      });

    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
    const socket = io(`${apiBase}/realtime`, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('session:join', { sessionId: params.sessionId });
    });
    socket.on('session:participant_update', (evt: { participantCount?: number }) => {
      if (typeof evt?.participantCount === 'number') {
        setParticipantCount(evt.participantCount);
      }
    });
    socket.on(
      'session:chat',
      (evt: { id: string; senderName: string; message: string; sentAtUtc: string }) => {
        appendMessage(evt);
      },
    );
    socket.on(
      'session:hotspot_trigger',
      (evt: { hotspotId: string; title: string }) => {
        setActiveHotspot(evt.hotspotId);
        pushToast({ variant: 'info', message: `Guide spotlight: ${evt.title}` });
      },
    );

    return () => {
      cancelled = true;
      socket.disconnect();
      socketRef.current = null;
      if (livekitRoomRef.current) {
        livekitRoomRef.current.disconnect();
        livekitRoomRef.current = null;
      }
    };
  }, [accessToken, params.sessionId, setSessionConnection, appendMessage, setActiveHotspot, pushToast]);

  const activeHotspot = hotspots.find((h) => h.id === activeHotspotId) ?? null;

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    if (socketRef.current?.connected) {
      socketRef.current.emit('session:chat', {
        sessionId: params.sessionId,
        message: trimmed,
      });
    } else {
      appendMessage({
        id: `local-${Date.now()}`,
        senderName: 'You',
        message: trimmed,
        sentAtUtc: new Date().toISOString(),
      });
    }
    setChatText('');
  };

  const handleCreateVrHandoff = async () => {
    if (!features?.webxrVr) return;
    if (!accessToken) {
      pushToast({ variant: 'warning', message: 'Sign in with a confirmed booking to generate VR headset code.' });
      return;
    }
    try {
      const res = await apiClient.post<{ code: string; vrUrl: string }>(
        ENDPOINTS.SESSIONS.VR_HANDOFF(params.sessionId),
        {},
      );
      setVrHandoffUrl(res.data.vrUrl);
      pushToast({ variant: 'success', message: `Headset code ${res.data.code} ready (5 min expiry).` });
    } catch {
      pushToast({ variant: 'warning', message: 'Confirmed booking required for VR handoff.' });
    }
  };

  const handleToggleVoice = async () => {
    const nextMuted = !isMicMuted;
    if (livekitRoomRef.current && livekitConnected) {
      await livekitRoomRef.current.localParticipant
        .setMicrophoneEnabled(!nextMuted)
        .catch(() => {
          pushToast({ variant: 'warning', message: 'Microphone permission required for LiveKit audio.' });
        });
    }
    toggleMic();
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950 text-white">
      <div ref={audioContainerRef} className="hidden" />
      <WebXR360Player
        hlsUrl={hlsUrl}
        stereoLayout={stereoLayout}
        hotspots={hotspots}
        activeHotspotId={activeHotspotId}
        isMuted={isMicMuted}
        webxrEnabled={features?.webxrVr === true}
        onHotspotSelect={(spot) => setActiveHotspot(spot.id)}
        onVrStateChange={(active) => setVrActive(active)}
      />

      {/* Top HUD */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4">
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-black/60 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <p className="font-mono text-xs text-teal-300">SESSION {params.sessionId}</p>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            Topology: <span className="font-semibold text-white">{topology}</span> • LiveKit{' '}
            {livekitConnected ? 'Connected' : livekitToken ? 'Authorized' : 'Standby'} • {participantCount} Explorer(s)
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {features?.webxrVr && <button
            type="button"
            onClick={handleCreateVrHandoff}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/40 bg-black/60 px-3 py-2 text-xs font-semibold text-teal-200 backdrop-blur-md hover:bg-teal-500/20"
          >
            <AppIcon name="vrHeadset" size={15} />
            <span>Headset Handoff</span>
          </button>}
          <button
            type="button"
            onClick={handleToggleVoice}
            className={`rounded-xl px-3 py-2 text-xs font-semibold backdrop-blur-md ${isMicMuted ? 'bg-slate-800/80 text-slate-200' : 'bg-emerald-600 text-white'
              }`}
          >
            Voice: {isMicMuted ? 'Muted' : 'Live'}
          </button>
          <Link
            href="/bookings"
            className="rounded-xl border border-white/20 bg-black/60 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/10"
          >
            {isVrActive ? t('vr.exitVr') : 'Exit Tour'}
          </Link>
        </div>
      </div>

      {/* VR Handoff Modal Pill */}
      {vrHandoffUrl && (
        <div className="absolute right-4 top-20 z-20 max-w-sm rounded-2xl border border-teal-400/30 bg-slate-900/95 p-3 text-xs shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-teal-300">Open in Meta Quest / Android VR</span>
            <button
              type="button"
              onClick={() => setVrHandoffUrl(null)}
              className="text-slate-400 hover:text-white"
            >
              Dismiss
            </button>
          </div>
          <p className="mt-1 break-all font-mono text-[11px] text-slate-200">{vrHandoffUrl}</p>
        </div>
      )}

      {/* Active Hotspot Card */}
      {activeHotspot && (
        <div className="absolute left-4 top-24 z-10 max-w-xs rounded-2xl border border-amber-400/30 bg-slate-900/90 p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-300">{activeHotspot.title}</h2>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              className="text-[11px] text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-200">{activeHotspot.description}</p>
          {features?.historicalExperiences && activeHotspot.historicalFact && (
            <p className="mt-2 rounded-lg bg-white/5 p-2 text-[11px] text-teal-200">
              {activeHotspot.historicalFact}
            </p>
          )}
        </div>
      )}

      {/* Place-Linked Craft Keepsake Overlay (Bottom-Left) */}
      {features?.marketplace && activeLinkedCraft && (
        <div className="pointer-events-auto absolute bottom-4 left-4 hidden max-w-xs rounded-2xl border border-emerald-400/25 bg-slate-950/75 p-3 backdrop-blur-md md:block">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Place-Linked Artisan Craft
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-white">{activeLinkedCraft.title}</p>
              <p className="text-[11px] text-slate-300">
                {activeLinkedCraft.destination?.name ?? 'Heritage Guild'} ·{' '}
                <span className="font-mono font-bold text-emerald-300">
                  {formatPrice(activeLinkedCraft.basePriceMinor, activeLinkedCraft.baseCurrency)}
                </span>
              </p>
            </div>
            {features.productSales && <button
              type="button"
              onClick={() => {
                if (features?.productSales !== true) return;
                addItem({
                  productId: activeLinkedCraft.id,
                  variantId: 'default',
                  title: activeLinkedCraft.title,
                  qty: 1,
                  unitPriceMinor: activeLinkedCraft.basePriceMinor,
                  currency: activeLinkedCraft.baseCurrency,
                });
                pushToast({
                  variant: 'success',
                  message: `${activeLinkedCraft.title} added to your Harbour Bag.`,
                });
              }}
              className="shrink-0 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              + Bag
            </button>}
          </div>
        </div>
      )}

      {/* Hotspot Picker + Live Chat Overlay */}
      <div className="pointer-events-none absolute bottom-4 right-4 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap justify-end gap-1.5">
          {hotspots.map((spot) => (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveHotspot(spot.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium backdrop-blur-md ${activeHotspotId === spot.id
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
            Live Tour Q&A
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
          <form onSubmit={handleSendChat} className="flex gap-1.5">
            <input
              value={chatText}
              onChange={(e) => setChatText(e.target.value)}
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
    </div>
  );
}

export default function VirtualTourPlayerPage() {
  return (
    <SiteFeatureGate feature="live360">
      <VirtualTourPlayerContent />
    </SiteFeatureGate>
  );
}
