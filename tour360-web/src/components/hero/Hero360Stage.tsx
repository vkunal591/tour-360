'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { PanoramaSphereCanvas, type PanoramaSphereHandle } from '@/components/hero/PanoramaSphereCanvas';
import { AppIcon } from '@/components/ui/AppIcon';
import { isPublicHrefEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { HeroBottomControls, HeroHotspotPopover } from './helpers/HeroStageControls';
import { HeroHotspot, HeroPanoramaChapter, isHeroHotspotEnabled } from './helpers/heroStage.types';

export function Hero360Stage() {
  const sphereRef = useRef<PanoramaSphereHandle>(null);
  const compassRef = useRef<HTMLSpanElement>(null);
  const hotspotRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const { data: siteConfig } = usePublicSiteConfig();

  const [chapterIdx, setChapterIdx] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [activeHotspot, setActiveHotspot] = useState<HeroHotspot | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  const features = siteConfig?.features;
  const chapters: HeroPanoramaChapter[] = (siteConfig?.hero?.banners ?? [])
    .filter((b) => b.enabled && (!b.featureKey || features?.[b.featureKey]))
    .map((b) => ({
      id: b.id,
      label: b.name,
      location: b.eyebrow ?? '',
      imageUrl: isMobileViewport && b.mobileImageUrl ? b.mobileImageUrl : b.desktopImageUrl,
      defaultYaw: b.defaultYaw,
      defaultPitch: b.defaultPitch,
      ctaHref: b.primaryCta?.href,
      ctaLabel: b.primaryCta?.label,
      hotspots: b.hotspots.map((s) => ({
        id: s.id,
        yawDeg: s.yawDeg,
        pitchDeg: s.pitchDeg,
        tag: s.tag ?? 'Featured experience',
        title: s.title,
        description: s.description ?? '',
        href: s.cta?.href ?? '/',
        ctaLabel: s.cta?.label ?? 'Explore now',
      })),
    }));

  const chapter = chapters[chapterIdx] ?? chapters[0];
  const enabledHotspots = (chapter?.hotspots ?? []).filter((spot) => isHeroHotspotEnabled(spot.href, features));
  const enabledActions = [
    features?.tourBookings ? 'book a verified local guide' : null,
    features?.marketplace ? 'discover place-linked crafts' : null,
  ].filter((a): a is string => Boolean(a));

  const rotationSeconds = siteConfig?.hero?.rotationIntervalSeconds ?? 0;

  useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsMobileViewport(media.matches);
    syncViewport();
    media.addEventListener('change', syncViewport);
    return () => media.removeEventListener('change', syncViewport);
  }, []);

  useEffect(() => { if (siteConfig?.hero) setAutoRotate(siteConfig.hero.autoRotate); }, [siteConfig?.hero]);
  useEffect(() => {
    if (chapters.length <= 1 || rotationSeconds <= 0 || activeHotspot) return;
    const timer = window.setInterval(() => {
      setChapterIdx((idx) => (idx + 1) % chapters.length);
    }, rotationSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [chapters.length, rotationSeconds, activeHotspot]);
  useEffect(() => { if (chapterIdx >= chapters.length) setChapterIdx(0); }, [chapterIdx, chapters.length]);
  useEffect(() => {
    if (activeHotspot && !enabledHotspots.some((s) => s.id === activeHotspot.id)) setActiveHotspot(null);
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
  const activeBanner = siteConfig.hero.banners?.[chapterIdx];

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

      <div className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-b from-sky-950/45 via-slate-950/15 to-slate-950/65" style={{ opacity: siteConfig.hero.overlayOpacity ?? 0.45 }} />

      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {enabledHotspots.map((spot) => {
          const isOpen = activeHotspot?.id === spot.id;
          return (
            <button
              key={spot.id}
              ref={(el) => { hotspotRefs.current[spot.id] = el; }}
              type="button"
              onClick={() => { setActiveHotspot(isOpen ? null : spot); setAutoRotate(false); sphereRef.current?.panTo(spot.yawDeg, spot.pitchDeg); }}
              style={{ opacity: 0 }}
              className={`absolute left-0 top-0 inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold shadow-lg backdrop-blur-md transition-colors ${isOpen ? 'scale-105 border-white bg-primary text-white' : 'border-white/50 bg-slate-950/60 text-white hover:bg-primary'}`}
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-sky-300" />
              <span className="whitespace-nowrap">{spot.title}</span>
            </button>
          );
        })}
      </div>

      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 pb-8 pt-24 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-white/15 px-4 py-1 text-[11px] font-bold uppercase tracking-widest text-white backdrop-blur-md">
          <AppIcon name="video360" size={13} />
          {chapter.location} · Drag Anywhere To Look Around
        </span>
        <h1 className="mt-4 font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight text-white drop-shadow-md sm:text-8xl md:text-[7.5rem]">
          {activeBanner?.title ?? 'WORLD 360°'}
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-xs font-medium leading-relaxed text-white/95 drop-shadow sm:text-sm">
          {activeBanner?.subtitle ?? 'Rotate 360° across real monuments and scenic horizons'}
          {enabledActions.length ? `, then ${enabledActions.join(' or ')}.` : '.'}
        </p>
        {(activeBanner?.primaryCta || activeBanner?.secondaryCta) && (
          <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-3">
            {activeBanner.primaryCta && isPublicHrefEnabled(features, activeBanner.primaryCta.href) && (
              <Link
                href={activeBanner.primaryCta.href}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white shadow-lg transition hover:bg-primary-hover"
              >
                <span>{activeBanner.primaryCta.label}</span>
                <AppIcon name="arrowRight" size={14} />
              </Link>
            )}
            {activeBanner.secondaryCta && isPublicHrefEnabled(features, activeBanner.secondaryCta.href) && (
              <Link
                href={activeBanner.secondaryCta.href}
                className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-5 py-2.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/25"
              >
                <span>{activeBanner.secondaryCta.label}</span>
              </Link>
            )}
          </div>
        )}
      </div>

      {activeHotspot && <HeroHotspotPopover hotspot={activeHotspot} onClose={() => setActiveHotspot(null)} />}

      {siteConfig.hero.showControls !== false && (
        <HeroBottomControls
          chapters={chapters}
          chapterIdx={chapterIdx}
          chapter={chapter}
          autoRotate={autoRotate}
          compassRef={compassRef}
          canOpenLiveTour={Boolean(features?.live360)}
          onSelectChapter={selectChapter}
          onToggleRotate={() => setAutoRotate((v) => !v)}
          onZoomIn={() => sphereRef.current?.adjustFov(-8)}
          onZoomOut={() => sphereRef.current?.adjustFov(8)}
          onResetAngle={() => { sphereRef.current?.panTo(chapter.defaultYaw, chapter.defaultPitch, 68); setActiveHotspot(null); }}
        />
      )}
    </div>
  );
}
