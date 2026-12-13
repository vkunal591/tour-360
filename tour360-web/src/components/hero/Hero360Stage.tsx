'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  PanoramaSphereCanvas,
  type PanoramaSphereHandle,
} from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon } from '@/components/ui/AppIcon';
import { usePublicSiteConfig } from '@/lib/siteConfig';

export interface HeroHotspot {
  id: string;
  yawDeg: number;
  pitchDeg: number;
  tag: string;
  title: string;
  description: string;
  href: string;
  ctaLabel: string;
}

export interface HeroPanoramaChapter {
  id: string;
  label: string;
  location: string;
  imageUrl: string;
  defaultYaw: number;
  defaultPitch: number;
  hotspots: HeroHotspot[];
  ctaHref?: string;
  ctaLabel?: string;
}

export function Hero360Stage() {
  const sphereRef = useRef<PanoramaSphereHandle>(null);
  const compassRef = useRef<HTMLSpanElement>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const { data: siteConfig } = usePublicSiteConfig();

  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<HeroHotspot | null>(null);

  const chapters: HeroPanoramaChapter[] = (siteConfig?.hero?.banners ?? []).filter((banner) =>
    banner.enabled && (!banner.featureKey || siteConfig?.features[banner.featureKey]),
  ).map((banner) => ({
      id: banner.id,
      label: banner.name,
      location: banner.eyebrow ?? '',
      imageUrl: banner.desktopImageUrl,
      defaultYaw: banner.defaultYaw,
      defaultPitch: banner.defaultPitch,
      ctaHref: banner.primaryCta?.href,
      ctaLabel: banner.primaryCta?.label,
      hotspots: banner.hotspots.map((spot) => ({
        id: spot.id,
        yawDeg: spot.yawDeg,
        pitchDeg: spot.pitchDeg,
        tag: spot.tag ?? 'Featured experience',
        title: spot.title,
        description: spot.description ?? '',
        href: spot.cta?.href ?? '/',
        ctaLabel: spot.cta?.label ?? 'Explore now',
      })),
    }));
  const chapter = chapters[chapterIdx] ?? chapters[0];
  const features = siteConfig?.features;
  const enabledHotspots = (chapter?.hotspots ?? []).filter((spot) => {
    if (!features) return false;
    if (spot.href.startsWith('/marketplace')) return features.marketplace;
    if (spot.href.startsWith('/virtual-tour/')) return features.live360;
    if (spot.href.includes('format=vr_webxr')) {
      return features.destinationDiscovery && features.tourBookings && features.webxrVr;
    }
    if (spot.href.startsWith('/destinations')) return features.destinationDiscovery;
    return false;
  });
  const enabledActions = [
    features?.tourBookings ? 'book a verified local guide' : null,
    features?.marketplace ? 'discover place-linked crafts' : null,
  ].filter((action): action is string => Boolean(action));

  useEffect(() => {
    if (siteConfig?.hero) setAutoRotate(siteConfig.hero.autoRotate);
  }, [siteConfig?.hero?.autoRotate]);

  useEffect(() => {
    if (chapterIdx >= chapters.length) setChapterIdx(0);
  }, [chapterIdx, chapters.length]);

  useEffect(() => {
    if (activeHotspot && !enabledHotspots.some((spot) => spot.id === activeHotspot.id)) {
      setActiveHotspot(null);
    }
  }, [activeHotspot, enabledHotspots]);

  const selectChapter = (idx: number) => {
    const next = chapters[idx];
    if (!next) return;
    setChapterIdx(idx);
    setActiveHotspot(null);
    sphereRef.current?.panTo(next.defaultYaw, next.defaultPitch, 68);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') sphereRef.current?.nudgeYawPitch(-28, 0);
    if (e.key === 'ArrowRight') sphereRef.current?.nudgeYawPitch(28, 0);
    if (e.key === 'ArrowUp') sphereRef.current?.nudgeYawPitch(0, 18);
    if (e.key === 'ArrowDown') sphereRef.current?.nudgeYawPitch(0, -18);
    if (e.key === '+' || e.key === '=') sphereRef.current?.adjustFov(-8);
    if (e.key === '-') sphereRef.current?.adjustFov(8);
    if (e.key === 'Escape') setActiveHotspot(null);
  };

  if (!siteConfig?.hero?.enabled || !chapter) return null;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="Interactive 360-degree panoramic world hero. Drag horizontally or vertically to look around."
      className="relative flex min-h-[590px] w-full flex-col justify-between overflow-hidden bg-slate-900 outline-none sm:min-h-[650px] lg:min-h-[700px]"
    >
      <PanoramaSphereCanvas
        ref={sphereRef}
        imageUrl={chapter.imageUrl}
        defaultYaw={chapter.defaultYaw}
        defaultPitch={chapter.defaultPitch}
        autoRotate={autoRotate}
        hotspots={enabledHotspots}
        hotspotRefs={hotspotRefs}
        compassRef={compassRef}
      />

      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-sky-950/45 via-slate-950/15 to-slate-950/65" style={{ opacity: siteConfig?.hero?.overlayOpacity ?? 0.45 }} />

      {/* Projected Clickable In-Sphere 360° Hotspots */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {enabledHotspots.map((spot) => {
          const isOpen = activeHotspot?.id === spot.id;
          return (
            <button
              key={spot.id}
              ref={(el) => {
                hotspotRefs.current[spot.id] = el;
              }}
              type="button"
              onClick={() => {
                setActiveHotspot(isOpen ? null : spot);
                setAutoRotate(false);
                sphereRef.current?.panTo(spot.yawDeg, spot.pitchDeg);
              }}
              style={{ opacity: 0 }}
              className={`absolute left-0 top-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition-colors ${
                isOpen
                  ? 'border-white bg-primary text-white scale-105'
                  : 'border-white/50 bg-slate-950/60 text-white hover:bg-primary'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-sky-300 animate-pulse" />
              <span className="whitespace-nowrap">{spot.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Centered Reference Headline Layer */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 pb-8 pt-24 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/15 px-4 py-1 text-[11px] font-bold uppercase tracking-widest text-white backdrop-blur-md">
          <AppIcon name="video360" size={13} />
          {chapter.location} · Drag Anywhere To Look Around
        </span>
        <h1 className="mt-4 font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight text-white drop-shadow-md sm:text-8xl md:text-[7.5rem]">
          {siteConfig?.hero?.banners?.[chapterIdx]?.title ?? 'WORLD 360°'}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-xs font-medium leading-relaxed text-white/95 drop-shadow sm:text-sm">
          {siteConfig?.hero?.banners?.[chapterIdx]?.subtitle ?? 'Rotate 360° across real monuments and scenic horizons'}
          {enabledActions.length ? `, then ${enabledActions.join(' or ')}.` : '.'}
        </p>
      </div>

      {/* Active Hotspot Popover Card */}
      {activeHotspot && (
        <div className="pointer-events-auto relative z-20 mx-auto mb-3 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/30 bg-surface/95 p-4 text-left shadow-2xl backdrop-blur-md sm:absolute sm:bottom-24 sm:right-8 sm:mb-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
                {activeHotspot.tag}
              </span>
              <h2 className="mt-1 text-sm font-extrabold text-text-primary">
                {activeHotspot.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveHotspot(null)}
              aria-label="Close hotspot details"
              className="rounded-full p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
            >
              <AppIcon name="x" size={14} />
            </button>
          </div>
          <p className="mt-1.5 text-xs text-text-secondary">{activeHotspot.description}</p>
          <div className="mt-3 flex items-center justify-end gap-2">
            <Link
              href={activeHotspot.href}
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-[11px] font-bold text-on-primary transition hover:bg-primary-hover"
            >
              <span>{activeHotspot.ctaLabel}</span>
              <AppIcon name="arrowRight" size={12} />
            </Link>
          </div>
        </div>
      )}

      {/* Bottom Interactive 360° Controls & Chapter Switcher Strip */}
      {siteConfig?.hero?.showControls !== false && <div className="pointer-events-none relative z-10 mx-auto mb-12 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:mb-14 sm:px-6">
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/50 p-1 backdrop-blur-md">
          {chapters.map((chap, idx) => {
            const active = chapterIdx === idx;
            return (
              <button
                key={chap.id}
                type="button"
                onClick={() => selectChapter(idx)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-primary text-white shadow-sm'
                    : 'text-white/85 hover:bg-white/15 hover:text-white'
                }`}
              >
                {chap.label}
              </button>
            );
          })}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/50 p-1 text-[11px] font-semibold text-white backdrop-blur-md">
          <span
            ref={compassRef}
            className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-200 tabular-nums sm:inline-flex"
          >
            N 025°
          </span>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className="rounded-full px-2.5 py-1 transition hover:bg-white/15"
            title={autoRotate ? 'Pause ambient 360° rotation' : 'Resume ambient 360° rotation'}
          >
            {autoRotate ? 'Pause Spin' : 'Auto Spin'}
          </button>

          <button
            type="button"
            onClick={() => sphereRef.current?.adjustFov(-8)}
            aria-label="Zoom in 360 view"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 font-bold hover:bg-white/25"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => sphereRef.current?.adjustFov(8)}
            aria-label="Zoom out 360 view"
            className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 font-bold hover:bg-white/25"
          >
            −
          </button>

          <button
            type="button"
            onClick={() => {
              sphereRef.current?.panTo(chapter.defaultYaw, chapter.defaultPitch, 68);
              setActiveHotspot(null);
            }}
            aria-label="Reset 360 angle"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 hover:bg-white/25"
            title="Reset 360° Angle"
          >
            <AppIcon name="rotateCcw" size={11} />
          </button>

          {features?.live360 && chapter.ctaHref && <Link
            href={chapter.ctaHref}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-900 transition hover:bg-primary hover:text-white"
          >
            <AppIcon name="vrHeadset" size={12} />
            <span>{chapter.ctaLabel ?? 'Open configured tour'}</span>
          </Link>}
        </div>
      </div>}
    </div>
  );
}
