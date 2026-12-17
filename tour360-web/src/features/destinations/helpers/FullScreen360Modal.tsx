'use client';

import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import type { CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { PanoramaSphereCanvas, type PanoramaSphereHandle } from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon } from '@/components/ui/AppIcon';
import {
  getLocalClock,
  LinkedProductItem,
  ShowcaseCardModel,
  TourItem,
} from '../destinations.model';

interface FullScreen360ModalProps {
  open: boolean;
  activeCard: ShowcaseCardModel | null;
  features?: SiteFeatureFlags;
  now: Date;
  fullSphereRef: React.RefObject<PanoramaSphereHandle | null>;
  fullCompassRef: React.RefObject<HTMLSpanElement | null>;
  fullViewAutoRotate: boolean;
  onToggleAutoRotate: () => void;
  inspectorTimeline: Array<{ year: string; event: string }>;
  activeEraIdx: number;
  onSelectEra: (idx: number) => void;
  availableTours: TourItem[];
  linkedProducts: LinkedProductItem[];
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onHop: (dir: -1 | 1) => void;
  onInspectProduct: (item: LinkedProductItem) => void;
  onOpenProductsDrawer: () => void;
  onClose: () => void;
}

export function FullScreen360Modal({
  open,
  activeCard,
  features,
  now,
  fullSphereRef,
  fullCompassRef,
  fullViewAutoRotate,
  onToggleAutoRotate,
  inspectorTimeline,
  activeEraIdx,
  onSelectEra,
  availableTours,
  linkedProducts,
  formatPrice,
  onHop,
  onInspectProduct,
  onOpenProductsDrawer,
  onClose,
}: FullScreen360ModalProps) {
  return (
    <AnimatePresence>
      {open && activeCard && (
        <motion.div
          key="full-view-360-mode"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={`Full 360° view of ${activeCard.title}`}
          className="fixed inset-0 z-50 flex h-dvh w-screen flex-col justify-between overflow-hidden bg-slate-950 text-white"
        >
          <PanoramaSphereCanvas ref={fullSphereRef} imageUrl={activeCard.image} defaultYaw={35} defaultPitch={5} autoRotate={fullViewAutoRotate} compassRef={fullCompassRef} className="absolute inset-0 z-0 h-full w-full cursor-grab active:cursor-grabbing" />
          <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-slate-950/55 via-transparent to-slate-950/75" />

          <div className="pointer-events-none relative z-10 flex flex-wrap items-start justify-between gap-3 p-4 sm:p-6">
            <div className="pointer-events-auto rounded-2xl border border-white/25 bg-slate-950/65 px-4 py-3 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold uppercase text-white"><AppIcon name="mapPin" size={10} />{activeCard.location}</span>
                <span className="font-mono text-[11px] font-semibold text-sky-200 tabular-nums">{getLocalClock(activeCard.timezone, now)}</span>
                <span ref={fullCompassRef} className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-bold text-white tabular-nums">NE 035°</span>
              </div>
              <h2 className="mt-1 text-lg font-extrabold tracking-tight sm:text-xl">{activeCard.title} — 360° Full View</h2>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => onHop(-1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-white/25 bg-slate-950/65 px-3 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15"><AppIcon name="chevronLeft" size={14} /> Prev</button>
              <button type="button" onClick={() => onHop(1)} className="inline-flex h-9 items-center gap-1 rounded-full border border-white/25 bg-slate-950/65 px-3 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15">Next <AppIcon name="chevronRight" size={14} /></button>
              <button type="button" onClick={onToggleAutoRotate} className="h-9 rounded-full border border-white/25 bg-slate-950/65 px-3.5 text-xs font-bold text-white backdrop-blur-md hover:bg-white/15">{fullViewAutoRotate ? 'Pause Spin' : 'Auto Spin'}</button>
              <button type="button" onClick={() => fullSphereRef.current?.adjustFov(-8)} aria-label="Zoom in" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-sm font-bold text-white backdrop-blur-md hover:bg-white/15">+</button>
              <button type="button" onClick={() => fullSphereRef.current?.adjustFov(8)} aria-label="Zoom out" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-slate-950/65 text-sm font-bold text-white backdrop-blur-md hover:bg-white/15">−</button>
              <button type="button" onClick={onClose} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-extrabold text-slate-900 shadow-lg transition hover:bg-primary hover:text-white"><AppIcon name="minimize2" size={13} /><span>Exit Full 360°</span></button>
            </div>
          </div>

          <div className="pointer-events-none relative z-10 flex flex-wrap items-end justify-between gap-4 p-4 sm:p-6">
            {features?.historicalExperiences && inspectorTimeline.length > 0 && (
              <div className="pointer-events-auto max-w-md rounded-2xl border border-white/25 bg-slate-950/70 p-4 backdrop-blur-md">
                <div className="flex flex-wrap gap-1.5">
                  {inspectorTimeline.map((item, idx) => (
                    <button key={`${item.year}-${idx}`} type="button" onClick={() => onSelectEra(idx)} className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${activeEraIdx === idx ? 'bg-primary text-white' : 'bg-white/10 text-slate-200 hover:bg-white/20'}`}>{item.year}</button>
                  ))}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-100">{(inspectorTimeline[activeEraIdx] ?? inspectorTimeline[0])?.event}</p>
              </div>
            )}

            <div className="pointer-events-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/25 bg-slate-950/70 p-3 backdrop-blur-md">
              {features?.tourBookings && availableTours[0] && (
                <Link href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white shadow-md hover:bg-primary-hover">
                  <AppIcon name="calendar" size={13} /> Book Walk · {formatPrice(availableTours[0].basePriceMinor, availableTours[0].baseCurrency)}
                </Link>
              )}
              {features?.marketplace && linkedProducts.length > 0 && (
                <>
                  <button type="button" onClick={() => onInspectProduct(linkedProducts[0])} className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"><AppIcon name="shoppingCart" size={13} />{linkedProducts[0].title}</button>
                  <button type="button" onClick={onOpenProductsDrawer} className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/40 bg-sky-500/20 px-4 py-2 text-xs font-bold text-sky-100 hover:bg-sky-500/35">View All Crafts ({linkedProducts.length})</button>
                </>
              )}
              {features?.live360 && availableTours[0] && (
                <Link href={`/bookings/new?packageId=${availableTours[0].id}&destination=${encodeURIComponent(activeCard.slug)}`} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-bold text-slate-900 hover:bg-sky-300"><AppIcon name="video360" size={13} />View tour options</Link>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
