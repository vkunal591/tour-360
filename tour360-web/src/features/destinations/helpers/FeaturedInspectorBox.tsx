'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { CurrencyCode, SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { getDestinationVisual } from '@/lib/visuals';
import {
  getLocalClock,
  GuideItem,
  handleImageError,
  LinkedProductItem,
  ShowcaseCardModel,
  TourItem,
} from '../destinations.model';
import { DraggableMiniPanorama } from './FeaturedViewBoxPrimitives';
import { InspectorRightPanel } from './InspectorRightPanel';

const HEADER_SLIDE_VARIANTS = {
  enter: (direction: -1 | 1) => ({ opacity: 0, x: direction * 24 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: -1 | 1) => ({ opacity: 0, x: direction * -24 }),
};

const BODY_SLIDE_VARIANTS = {
  enter: (direction: -1 | 1) => ({ opacity: 0, x: direction * 36 }),
  center: { opacity: 1, x: 0 },
  exit: (direction: -1 | 1) => ({ opacity: 0, x: direction * -36 }),
};

interface FeaturedInspectorBoxProps {
  activeCard: ShowcaseCardModel | null;
  features?: SiteFeatureFlags;
  now: Date;
  navigationDirection: -1 | 1;
  inspectorTimeline: Array<{ year: string; event: string }>;
  activeEraIdx: number;
  onEraSelect: (idx: number) => void;
  toursLoading: boolean;
  availableTours: TourItem[];
  guides: GuideItem[];
  productsLoading: boolean;
  linkedProducts: LinkedProductItem[];
  qtyByProduct: Map<string, number>;
  formatPrice: (minor: number, currency?: CurrencyCode) => string;
  onHop: (dir: -1 | 1) => void;
  onOpenFull360: () => void;
  onClose: () => void;
  onOpenProductsDrawer: () => void;
  onInspectProduct: (item: LinkedProductItem) => void;
  onAddCraft: (item: LinkedProductItem) => void;
}

export function FeaturedInspectorBox({
  activeCard,
  features,
  now,
  navigationDirection,
  inspectorTimeline,
  activeEraIdx,
  onEraSelect,
  toursLoading,
  availableTours,
  guides,
  productsLoading,
  linkedProducts,
  qtyByProduct,
  formatPrice,
  onHop,
  onOpenFull360,
  onClose,
  onOpenProductsDrawer,
  onInspectProduct,
  onAddCraft,
}: FeaturedInspectorBoxProps) {
  return (
    <AnimatePresence initial={false}>
      {activeCard && (
        <motion.div
          key="featured-top-viewbox"
          initial={{ opacity: 0, height: 0, marginTop: 0, scale: 0.985 }}
          animate={{ opacity: 1, height: 'auto', marginTop: 24, scale: 1 }}
          exit={{ opacity: 0, height: 0, marginTop: 0, scale: 0.985 }}
          transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="rounded-3xl border border-primary/35 bg-elevated p-5 shadow-xl sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <AnimatePresence mode="wait" custom={navigationDirection}>
                <motion.div key={`header-${activeCard.id}`} custom={navigationDirection} variants={HEADER_SLIDE_VARIANTS} initial="enter" animate="center" exit="exit" transition={{ duration: 0.18 }}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-on-primary"><AppIcon name="mapPin" size={10} />{activeCard.location}</span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-text-secondary tabular-nums"><AppIcon name="clock" size={11} className="text-primary" />Local Time: {getLocalClock(activeCard.timezone, now)}</span>
                  </div>
                  <h3 className="mt-1.5 text-xl font-extrabold tracking-tight text-text-primary sm:text-2xl">{activeCard.title}</h3>
                </motion.div>
              </AnimatePresence>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => onHop(-1)} aria-label="Previous destination" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"><AppIcon name="chevronLeft" size={15} /></button>
                  <button type="button" onClick={() => onHop(1)} aria-label="Next destination" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"><AppIcon name="chevronRight" size={15} /></button>
                </div>
                {features?.live360 && (
                  <button type="button" onClick={onOpenFull360} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-on-primary shadow-md transition hover:bg-primary-hover">
                    <AppIcon name="maximize2" size={14} /><span>Load in 360°</span>
                  </button>
                )}
                <button type="button" onClick={onClose} aria-label="Close destination view box" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"><AppIcon name="x" size={15} /></button>
              </div>
            </div>

            <AnimatePresence mode="wait" custom={navigationDirection}>
              <motion.div key={`body-${activeCard.id}`} custom={navigationDirection} variants={BODY_SLIDE_VARIANTS} initial="enter" animate="center" exit="exit" transition={{ duration: 0.2, ease: 'easeOut' }} className="mt-5 grid gap-6 lg:grid-cols-[1.05fr,0.95fr]">
                <div className="space-y-4">
                  {features?.live360 && activeCard.image ? (
                    <DraggableMiniPanorama image={activeCard.image} title={activeCard.title} />
                  ) : !activeCard.image ? (
                    <div className="flex h-52 w-full items-center justify-center rounded-2xl border border-border bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950 sm:h-60"><span className="text-xs font-semibold text-white/70">Media pending upload</span></div>
                  ) : (
                    <img src={activeCard.image} alt={activeCard.title} loading="lazy" onError={(e) => handleImageError(e, getDestinationVisual(activeCard.slug || activeCard.title))} className="h-52 w-full rounded-2xl border border-border object-cover sm:h-60" />
                  )}

                  {features?.historicalExperiences && inspectorTimeline.length > 0 && (
                    <div className="rounded-2xl border border-border bg-surface p-4">
                      <div className="mb-2.5 flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">Historical Era Highlights</span>
                        <span className="text-[11px] font-semibold text-primary">Tap era to read</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {inspectorTimeline.map((item, idx) => (
                          <button key={`${item.year}-${idx}`} type="button" onClick={() => onEraSelect(idx)} className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${activeEraIdx === idx ? 'bg-primary text-on-primary' : 'border border-border bg-elevated text-text-secondary hover:text-text-primary'}`}>{item.year}</button>
                        ))}
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-text-secondary">{(inspectorTimeline[activeEraIdx] ?? inspectorTimeline[0])?.event}</p>
                    </div>
                  )}
                </div>

                <InspectorRightPanel
                  activeCard={activeCard}
                  features={features}
                  toursLoading={toursLoading}
                  availableTours={availableTours}
                  guides={guides}
                  productsLoading={productsLoading}
                  linkedProducts={linkedProducts}
                  qtyByProduct={qtyByProduct}
                  formatPrice={formatPrice}
                  onOpenProductsDrawer={onOpenProductsDrawer}
                  onInspectProduct={onInspectProduct}
                  onAddCraft={onAddCraft}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
