'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import type { SiteFeatureFlags } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';

const Hero360Stage = dynamic(
  () => import('@/components/hero/Hero360Stage').then((m) => m.Hero360Stage),
  {
    ssr: false,
    loading: () => (
      <div className="relative flex min-h-[590px] w-full flex-col items-center justify-center overflow-hidden bg-slate-900 px-6 pb-16 pt-28 text-center sm:min-h-[650px] lg:min-h-[700px]">
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950" />
        <div className="relative z-10 max-w-4xl">
          <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight text-white sm:text-8xl md:text-[7.5rem]">WORLD 360°</h1>
        </div>
      </div>
    ),
  },
);

interface HeroSearchSectionProps {
  showHeroStage: boolean;
  showHeroSearch?: boolean;
  siteFeatures?: SiteFeatureFlags;
  destinationDiscoveryEnabled: boolean;
  tourBookingsEnabled: boolean;
  marketplaceEnabled: boolean;
  heroLocation: string;
  heroFormat: string;
  heroGuests: string;
  onLocationChange: (v: string) => void;
  onFormatChange: (v: string) => void;
  onGuestsChange: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function HeroSearchSection({
  showHeroStage,
  showHeroSearch = true,
  siteFeatures,
  destinationDiscoveryEnabled,
  tourBookingsEnabled,
  marketplaceEnabled,
  heroLocation,
  heroFormat,
  heroGuests,
  onLocationChange,
  onFormatChange,
  onGuestsChange,
  onSubmit,
}: HeroSearchSectionProps) {
  const fallbackCta = destinationDiscoveryEnabled
    ? { href: '/destinations', label: 'Explore Destinations' }
    : tourBookingsEnabled
      ? { href: '/bookings/new', label: 'Browse Tours' }
      : marketplaceEnabled
        ? { href: '/marketplace', label: 'Browse Marketplace' }
        : null;

  return (
    <section className="relative w-full">
      {showHeroStage ? (
        <Hero360Stage />
      ) : (
        <div className="relative flex min-h-[590px] w-full flex-col items-center justify-center overflow-hidden bg-slate-900 px-6 pb-16 pt-28 text-center sm:min-h-[650px] lg:min-h-[700px]">
          <div className="absolute inset-0 bg-gradient-to-b from-sky-950/45 via-slate-950/25 to-slate-950/75" />
          <div className="relative z-10 max-w-4xl text-white">
            <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight sm:text-8xl md:text-[7.5rem]">DISCOVER THE WORLD</h1>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/90">Explore enabled destinations, tours, and local collections.</p>
            {fallbackCta && (
              <Link href={fallbackCta.href} className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-slate-900 shadow-md transition hover:bg-primary hover:text-white">
                {fallbackCta.label} <AppIcon name="arrowRight" size={14} />
              </Link>
            )}
          </div>
        </div>
      )}

      {destinationDiscoveryEnabled && showHeroSearch && (
        <div className="relative z-30 mx-auto -mt-9 max-w-5xl px-4 sm:px-6">
          <form onSubmit={onSubmit} className="grid gap-2 rounded-3xl border border-border bg-surface p-2 shadow-xl md:grid-cols-[1.2fr,1fr,1fr,auto] md:rounded-full">
            <label className="flex items-center gap-2.5 rounded-full px-4 py-2 transition hover:bg-elevated/70">
              <AppIcon name="mapPin" size={16} className="shrink-0 text-primary" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">Destination</span>
                <input type="text" value={heroLocation} onChange={(e) => onLocationChange(e.target.value)} placeholder="Search destinations..." className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none placeholder:text-text-muted" />
              </div>
            </label>

            <label className="flex items-center gap-2.5 rounded-full border-t border-border px-4 py-2 transition hover:bg-elevated/70 md:border-l md:border-t-0">
              <AppIcon name="video360" size={16} className="shrink-0 text-sky-accent" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">Tour Format</span>
                <select value={heroFormat} onChange={(e) => onFormatChange(e.target.value)} className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none">
                  <option value="all">All Formats</option>
                  {tourBookingsEnabled && siteFeatures?.experience2d && <option value="2d_normal">2D Guided</option>}
                  {tourBookingsEnabled && siteFeatures?.live360 && <option value="360">Live 360° Guided</option>}
                  {tourBookingsEnabled && siteFeatures?.webxrVr && <option value="vr_webxr">WebXR VR Room</option>}
                  {tourBookingsEnabled && siteFeatures?.historicalExperiences && <option value="historical_interactive">Historical Interactive</option>}
                </select>
              </div>
            </label>

            <label className="flex items-center gap-2.5 rounded-full border-t border-border px-4 py-2 transition hover:bg-elevated/70 md:border-l md:border-t-0">
              <AppIcon name="users" size={16} className="shrink-0 text-emerald-600" />
              <div className="min-w-0 flex-1 text-left">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-text-muted">Session Group</span>
                <select value={heroGuests} onChange={(e) => onGuestsChange(e.target.value)} className="w-full bg-transparent text-xs font-semibold text-text-primary outline-none">
                  <option value="private">Private (1–2)</option>
                  <option value="family">Family (3–8)</option>
                  <option value="group">Public Group</option>
                </select>
              </div>
            </label>

            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-bold text-on-primary shadow-md transition hover:bg-primary-hover">
              <span>{tourBookingsEnabled ? 'Search Tours' : 'Explore Destinations'}</span>
              <AppIcon name="arrowRight" size={14} />
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
