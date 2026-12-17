'use client';

import React from 'react';
import Link from 'next/link';
import type { SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';

export function ThemeDomainCardsSection({
  features,
  onSelectDemoPackage,
  onAddDemoCraft,
}: {
  features?: SiteFeatureFlags;
  onSelectDemoPackage: () => void;
  onAddDemoCraft: () => void;
}) {
  return (
    <section id="cards" className="scroll-mt-24 space-y-6">
      <div>
        <p className="text-xs font-extrabold uppercase tracking-widest text-primary">06 · Domain Cards</p>
        <h2 className="mt-1 font-display text-2xl font-extrabold text-text-primary">Destination View Card, Package Card &amp; Place-Linked Craft Card</h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {features?.destinationDiscovery && (
          <article className="group relative h-[380px] overflow-hidden rounded-3xl border border-border shadow-md">
            <img src="/images/dest-taj-mahal.jpg" alt="Taj Mahal Courtyard" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />
            <div className="absolute inset-x-4 top-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-on-primary shadow"><span className="h-1.5 w-1.5 rounded-full bg-on-primary" />{features.live360 ? 'LIVE 360° HUB' : 'FEATURED DESTINATION'}</span>
              <span className="rounded-full bg-slate-950/75 px-2.5 py-1 text-[11px] font-bold text-white">★ 4.96</span>
            </div>
            <div className="absolute inset-x-5 bottom-5 space-y-2.5 text-white">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300"><AppIcon name="mapPin" size={13} /><span>Agra, India · Morning Light</span></div>
              <h3 className="font-display text-2xl font-extrabold leading-tight">Taj Mahal Marble Courtyard</h3>
              <p className="text-xs text-slate-200">Explore the heritage and stories of this landmark.</p>
              <div className="flex items-center justify-between pt-1">
                {features.tourBookings && features.live360 ? <span className="font-mono text-sm font-extrabold tabular-nums">From $29</span> : <span className="text-xs font-semibold">Destination story</span>}
                <Link href="/destinations/taj-mahal-agra" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-extrabold text-on-primary transition hover:bg-primary-hover"><span>{features.live360 ? 'Load in 360°' : 'Explore Destination'}</span><AppIcon name="arrowRight" size={13} /></Link>
              </div>
            </div>
          </article>
        )}

        {features?.tourBookings && features.webxrVr && (
          <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface shadow-sm transition hover:border-primary">
            <div>
              <div className="relative h-48 overflow-hidden">
                <img src="/images/dest-kyoto.jpg" alt="Kyoto Bamboo Trail" className="h-full w-full object-cover" />
                <span className="absolute left-3.5 top-3.5 rounded-full bg-primary px-3 py-1 text-[11px] font-extrabold text-on-primary shadow-sm">Top Emerald Pick</span>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between text-xs text-text-muted">
                  <span className="inline-flex items-center gap-1 font-semibold text-primary"><AppIcon name="mountain" size={14} />Nature &amp; Sanctuary</span>
                  <span className="font-mono font-bold">45 min · 8K VR</span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-text-primary">Kyoto Arashiyama Morning Zen Walk</h3>
                <ul className="space-y-1.5 text-xs text-text-secondary">
                  <li className="flex items-center gap-2"><AppIcon name="checkCircle" size={14} className="text-primary" /><span>Live bilingual heritage guide</span></li>
                  <li className="flex items-center gap-2"><AppIcon name="checkCircle" size={14} className="text-primary" /><span>Private family pass up to 6 screens</span></li>
                </ul>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border bg-elevated px-5 py-3.5">
              <div><span className="block text-[10px] font-bold uppercase text-text-muted">Per Session</span><span className="font-mono text-lg font-extrabold text-text-primary tabular-nums">$48.00</span></div>
              <AppButton onClick={onSelectDemoPackage}>Book 360° Slot</AppButton>
            </div>
          </article>
        )}

        {features?.marketplace && (
          <article className="flex flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface shadow-sm transition hover:border-primary">
            <div>
              <div className="relative h-48 overflow-hidden">
                <img src="/images/craft-marble.jpg" alt="Pietra Dura Inlay Keepsake" className="h-full w-full object-cover" />
                <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-bold text-emerald-300"><AppIcon name="store" size={12} />Linked to Agra Hub</span>
              </div>
              <div className="space-y-2.5 p-5">
                <span className="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-text-primary">Hand-Carved Makrana Marble</span>
                <h3 className="font-display text-lg font-extrabold text-text-primary">Pietra Dura Floral Jewellery Box</h3>
                <p className="text-xs leading-relaxed text-text-secondary">Inlaid with natural malachite and lapis gemstones directly in the Taj Ganj artisan quarter.</p>
              </div>
            </div>
            <div className="flex items-center justify-between border-t border-border bg-elevated px-5 py-3.5">
              <div><span className="block text-[10px] font-bold uppercase text-text-muted">Escrowed Craft</span><span className="font-mono text-lg font-extrabold text-text-primary tabular-nums">$84.00</span></div>
              {features.productSales && <AppButton icon="shoppingCart" onClick={onAddDemoCraft}>Add to Bag</AppButton>}
            </div>
          </article>
        )}
      </div>
    </section>
  );
}
