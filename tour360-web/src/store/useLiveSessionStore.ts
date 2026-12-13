'use client';

import { create } from 'zustand';
import { StreamTopology } from '@tour360/shared-contracts';

interface ChatMessage {
  id: string;
  senderName: string;
  message: string;
  sentAtUtc: string;
}

interface LiveSessionState {
  sessionId: string | null;
  topology: StreamTopology;
  hlsUrl: string | null;
  livekitToken: string | null;
  isMicMuted: boolean;
  isVrActive: boolean;
  activeHotspotId: string | null;
  messages: ChatMessage[];
  setSessionConnection: (params: {
    sessionId: string;
    topology: StreamTopology;
    hlsUrl: string | null;
    livekitToken: string | null;
  }) => void;
  toggleMic: () => void;
  setVrActive: (active: boolean) => void;
  setActiveHotspot: (id: string | null) => void;
  appendMessage: (msg: ChatMessage) => void;
  resetSession: () => void;
}

export const useLiveSessionStore = create<LiveSessionState>((set) => ({
  sessionId: null,
  topology: 'dual_stream',
  hlsUrl: null,
  livekitToken: null,
  isMicMuted: true,
  isVrActive: false,
  activeHotspotId: null,
  messages: [],
  setSessionConnection: (params) => set(params),
  toggleMic: () => set((s) => ({ isMicMuted: !s.isMicMuted })),
  setVrActive: (isVrActive) => set({ isVrActive }),
  setActiveHotspot: (activeHotspotId) => set({ activeHotspotId }),
  appendMessage: (msg) => set((s) => ({ messages: [...s.messages, msg] })),
  resetSession: () =>
    set({
      sessionId: null,
      hlsUrl: null,
      livekitToken: null,
      isMicMuted: true,
      isVrActive: false,
      activeHotspotId: null,
      messages: [],
    }),
}));
