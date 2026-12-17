'use client';

import React from 'react';
import Link from 'next/link';
import type { CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { HotspotItem, VrLinkedProduct } from '../virtualTour.model';

interface VirtualTourOverlaysProps {
  sessionId: string;
  topology: string;
  livekitConnected: boolean;
  livekitToken: string | null;
  participantCount: number;
  isMicMuted: boolean;
  isVrActive: boolean;
  exitVrLabel: string;
  features?: SiteFeatureFlags;
  vrHandoffUrl: string | null;
  activeHotspot: HotspotItem | null;
  activeLinkedCraft?: VrLinkedProduct;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onCreateVrHandoff: () => void;
  onToggleVoice: () => void;
  onDismissVrHandoff: () => void;
  onCloseHotspot: () => void;
  onAddCraftToCart: (craft: VrLinkedProduct) => void;
}

export function VirtualTourOverlays({
  sessionId,
  topology,
  livekitConnected,
  livekitToken,
  participantCount,
  isMicMuted,
  isVrActive,
  exitVrLabel,
  features,
  vrHandoffUrl,
  activeHotspot,
  activeLinkedCraft,
  formatPrice,
  onCreateVrHandoff,
  onToggleVoice,
  onDismissVrHandoff,
  onCloseHotspot,
  onAddCraftToCart,
}: VirtualTourOverlaysProps) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4">
        <div className="pointer-events-auto rounded-2xl border border-white/15 bg-black/60 px-4 py-2.5 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <p className="font-mono text-xs text-teal-300">SESSION {sessionId}</p>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-300">
            Topology: <span className="font-semibold text-white">{topology}</span> • LiveKit{' '}
            {livekitConnected ? 'Connected' : livekitToken ? 'Authorized' : 'Standby'} • {participantCount} Explorer(s)
          </p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          {features?.webxrVr && (
            <button type="button" onClick={onCreateVrHandoff} className="inline-flex items-center gap-1.5 rounded-xl border border-teal-400/40 bg-black/60 px-3 py-2 text-xs font-semibold text-teal-200 backdrop-blur-md hover:bg-teal-500/20">
              <AppIcon name="vrHeadset" size={15} />
              <span>Headset Handoff</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleVoice}
            className={`rounded-xl px-3 py-2 text-xs font-semibold backdrop-blur-md ${isMicMuted ? 'bg-slate-800/80 text-slate-200' : 'bg-emerald-600 text-white'}`}
          >
            Voice: {isMicMuted ? 'Muted' : 'Live'}
          </button>
          <Link href="/bookings" className="rounded-xl border border-white/20 bg-black/60 px-3 py-2 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/10">
            {isVrActive ? exitVrLabel : 'Exit Tour'}
          </Link>
        </div>
      </div>

      {vrHandoffUrl && (
        <div className="absolute right-4 top-20 z-20 max-w-sm rounded-2xl border border-teal-400/30 bg-slate-900/95 p-3 text-xs shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-teal-300">Open in Meta Quest / Android VR</span>
            <button type="button" onClick={onDismissVrHandoff} className="text-slate-400 hover:text-white">Dismiss</button>
          </div>
          <p className="mt-1 break-all font-mono text-[11px] text-slate-200">{vrHandoffUrl}</p>
        </div>
      )}

      {activeHotspot && (
        <div className="absolute left-4 top-24 z-10 max-w-xs rounded-2xl border border-amber-400/30 bg-slate-900/90 p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-start justify-between gap-2">
            <h2 className="text-sm font-bold text-amber-300">{activeHotspot.title}</h2>
            <button type="button" onClick={onCloseHotspot} className="text-[11px] text-slate-400 hover:text-white">Close</button>
          </div>
          <p className="mt-1.5 text-xs text-slate-200">{activeHotspot.description}</p>
          {features?.historicalExperiences && activeHotspot.historicalFact && (
            <p className="mt-2 rounded-lg bg-white/5 p-2 text-[11px] text-teal-200">{activeHotspot.historicalFact}</p>
          )}
        </div>
      )}

      {features?.marketplace && activeLinkedCraft && (
        <div className="pointer-events-auto absolute bottom-4 left-4 hidden max-w-xs rounded-2xl border border-emerald-400/25 bg-slate-950/75 p-3 backdrop-blur-md md:block">
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Place-Linked Artisan Craft</p>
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
            {features.productSales && (
              <button type="button" onClick={() => onAddCraftToCart(activeLinkedCraft)} className="shrink-0 rounded-full bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 transition hover:bg-emerald-400">
                + Bag
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
