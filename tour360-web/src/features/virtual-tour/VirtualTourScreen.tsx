'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { RemoteTrack, Room, RoomEvent, Track } from 'livekit-client';
import { io, Socket } from 'socket.io-client';
import { useAppTranslation } from '@/lib/i18n';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useAuthStore } from '@/store/useAuthStore';
import { useCartStore } from '@/store/useCartStore';
import { useLiveSessionStore } from '@/store/useLiveSessionStore';
import { useToastStore } from '@/store/useToastStore';
import { VirtualTourChatPanel } from './helpers/VirtualTourChatPanel';
import { VirtualTourOverlays } from './helpers/VirtualTourOverlays';
import { WebXR360Player } from './helpers/WebXR360Player';
import { createVrHandoff, fetchVrLinkedProducts, joinLiveSession } from './virtualTour.api';
import { DEMO_HOTSPOTS, HotspotItem, VrLinkedProduct } from './virtualTour.model';

export function VirtualTourScreen() {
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
    queryFn: fetchVrLinkedProducts,
  });

  const {
    topology, hlsUrl, livekitToken, isMicMuted, isVrActive, activeHotspotId, messages,
    setSessionConnection, toggleMic, setVrActive, setActiveHotspot, appendMessage,
  } = useLiveSessionStore();

  const destinationSlugHint = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('destination') ?? '' : '';
  const activeLinkedCraft = placeProducts.find((p) => {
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
    const handoffCode = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('handoff') ?? undefined : undefined;
    if (!accessToken) {
      setSessionConnection({ sessionId: params.sessionId, topology: 'dual_stream', hlsUrl: null, livekitToken: null });
      return;
    }

    joinLiveSession(params.sessionId, handoffCode)
      .then((res) => {
        if (cancelled) return;
        const data = res.data;
        setSessionConnection({ sessionId: data.tourSessionId, topology: data.streamTopology, hlsUrl: data.hlsPlaybackUrl, livekitToken: data.livekit.subscriberToken });
        setStereoLayout(data.stereoLayout ?? 'mono');
        if (data.hotspots?.length) setHotspots(data.hotspots);
        if (data.livekit?.url && data.livekit?.subscriberToken) {
          const room = new Room({ adaptiveStream: true, dynacast: true });
          livekitRoomRef.current = room;
          room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
            if (track.kind === Track.Kind.Audio && audioContainerRef.current) audioContainerRef.current.appendChild(track.attach());
          });
          room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => track.detach().forEach((el) => el.remove()));
          room.on(RoomEvent.Disconnected, () => setLivekitConnected(false));
          room.connect(data.livekit.url, data.livekit.subscriberToken)
            .then(() => !cancelled && setLivekitConnected(true))
            .catch(() => !cancelled && setLivekitConnected(false));
        }
      })
      .catch(() => !cancelled && setSessionConnection({ sessionId: params.sessionId, topology: 'dual_stream', hlsUrl: null, livekitToken: null }));

    const apiBase = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(/\/$/, '');
    const socket = io(`${apiBase}/realtime`, { auth: { token: accessToken }, transports: ['websocket', 'polling'] });
    socketRef.current = socket;
    socket.on('connect', () => socket.emit('session:join', { sessionId: params.sessionId }));
    socket.on('session:participant_update', (evt: { participantCount?: number }) => typeof evt?.participantCount === 'number' && setParticipantCount(evt.participantCount));
    socket.on('session:chat', appendMessage);
    socket.on('session:hotspot_trigger', (evt: { hotspotId: string; title: string }) => {
      setActiveHotspot(evt.hotspotId);
      pushToast({ variant: 'info', message: `Guide spotlight: ${evt.title}` });
    });

    return () => {
      cancelled = true;
      socket.disconnect();
      socketRef.current = null;
      livekitRoomRef.current?.disconnect();
      livekitRoomRef.current = null;
    };
  }, [accessToken, params.sessionId, setSessionConnection, appendMessage, setActiveHotspot, pushToast]);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatText.trim();
    if (!trimmed) return;
    if (socketRef.current?.connected) socketRef.current.emit('session:chat', { sessionId: params.sessionId, message: trimmed });
    else appendMessage({ id: `local-${Date.now()}`, senderName: 'You', message: trimmed, sentAtUtc: new Date().toISOString() });
    setChatText('');
  };

  const handleCreateVrHandoff = async () => {
    if (!features?.webxrVr) return;
    if (!accessToken) return pushToast({ variant: 'warning', message: 'Sign in with a confirmed booking to generate VR headset code.' });
    try {
      const res = await createVrHandoff(params.sessionId);
      setVrHandoffUrl(res.data.vrUrl);
      pushToast({ variant: 'success', message: `Headset code ${res.data.code} ready (5 min expiry).` });
    } catch {
      pushToast({ variant: 'warning', message: 'Confirmed booking required for VR handoff.' });
    }
  };

  const handleToggleVoice = async () => {
    const nextMuted = !isMicMuted;
    if (livekitRoomRef.current && livekitConnected) {
      await livekitRoomRef.current.localParticipant.setMicrophoneEnabled(!nextMuted).catch(() =>
        pushToast({ variant: 'warning', message: 'Microphone permission required for LiveKit audio.' }),
      );
    }
    toggleMic();
  };

  const handleAddCraftToCart = (craft: VrLinkedProduct) => {
    if (features?.productSales !== true) return;
    addItem({ productId: craft.id, variantId: 'default', title: craft.title, qty: 1, unitPriceMinor: craft.basePriceMinor, currency: craft.baseCurrency });
    pushToast({ variant: 'success', message: `${craft.title} added to your Harbour Bag.` });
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
        onVrStateChange={setVrActive}
      />
      <VirtualTourOverlays
        sessionId={params.sessionId}
        topology={topology}
        livekitConnected={livekitConnected}
        livekitToken={livekitToken}
        participantCount={participantCount}
        isMicMuted={isMicMuted}
        isVrActive={isVrActive}
        exitVrLabel={t('vr.exitVr')}
        features={features}
        vrHandoffUrl={vrHandoffUrl}
        activeHotspot={hotspots.find((h) => h.id === activeHotspotId) ?? null}
        activeLinkedCraft={activeLinkedCraft}
        formatPrice={formatPrice}
        onCreateVrHandoff={handleCreateVrHandoff}
        onToggleVoice={handleToggleVoice}
        onDismissVrHandoff={() => setVrHandoffUrl(null)}
        onCloseHotspot={() => setActiveHotspot(null)}
        onAddCraftToCart={handleAddCraftToCart}
      />
      <VirtualTourChatPanel
        hotspots={hotspots}
        activeHotspotId={activeHotspotId}
        messages={messages}
        chatText={chatText}
        onSelectHotspot={setActiveHotspot}
        onChatTextChange={setChatText}
        onSendChat={handleSendChat}
      />
    </div>
  );
}
