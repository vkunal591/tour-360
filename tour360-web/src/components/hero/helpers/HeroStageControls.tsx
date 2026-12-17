'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import type { HeroHotspot, HeroPanoramaChapter } from './heroStage.types';

export function HeroHotspotPopover({
  hotspot,
  onClose,
}: {
  hotspot: HeroHotspot;
  onClose: () => void;
}) {
  return (
    <div className="pointer-events-auto relative z-20 mx-auto mb-3 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-white/30 bg-surface/95 p-4 text-left shadow-2xl backdrop-blur-md sm:absolute sm:bottom-24 sm:right-8 sm:mb-0">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase text-primary">
            {hotspot.tag}
          </span>
          <h2 className="mt-1 text-sm font-extrabold text-text-primary">{hotspot.title}</h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close hotspot details"
          className="rounded-full p-1 text-text-muted hover:bg-elevated hover:text-text-primary"
        >
          <AppIcon name="x" size={14} />
        </button>
      </div>
      <p className="mt-1.5 text-xs text-text-secondary">{hotspot.description}</p>
      <div className="mt-3 flex items-center justify-end gap-2">
        <Link
          href={hotspot.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-[11px] font-bold text-on-primary transition hover:bg-primary-hover"
        >
          <span>{hotspot.ctaLabel}</span>
          <AppIcon name="arrowRight" size={12} />
        </Link>
      </div>
    </div>
  );
}

export function HeroBottomControls({
  chapters,
  chapterIdx,
  chapter,
  autoRotate,
  compassRef,
  canOpenLiveTour,
  onSelectChapter,
  onToggleRotate,
  onZoomIn,
  onZoomOut,
  onResetAngle,
}: {
  chapters: HeroPanoramaChapter[];
  chapterIdx: number;
  chapter: HeroPanoramaChapter;
  autoRotate: boolean;
  compassRef: React.RefObject<HTMLSpanElement | null>;
  canOpenLiveTour: boolean;
  onSelectChapter: (idx: number) => void;
  onToggleRotate: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetAngle: () => void;
}) {
  return (
    <div className="pointer-events-none relative z-10 mx-auto mb-12 flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 sm:mb-14 sm:px-6">
      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/50 p-1 backdrop-blur-md">
        {chapters.map((chap, idx) => (
          <button
            key={chap.id}
            type="button"
            onClick={() => onSelectChapter(idx)}
            className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
              chapterIdx === idx ? 'bg-primary text-white shadow-sm' : 'text-white/85 hover:bg-white/15 hover:text-white'
            }`}
          >
            {chap.label}
          </button>
        ))}
      </div>

      <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full border border-white/30 bg-slate-950/50 p-1 text-[11px] font-semibold text-white backdrop-blur-md">
        <span ref={compassRef} className="hidden items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-200 tabular-nums sm:inline-flex">
          N 025°
        </span>
        <button type="button" onClick={onToggleRotate} className="rounded-full px-2.5 py-1 transition hover:bg-white/15" title={autoRotate ? 'Pause ambient 360° rotation' : 'Resume ambient 360° rotation'}>
          {autoRotate ? 'Pause Spin' : 'Auto Spin'}
        </button>
        <button type="button" onClick={onZoomIn} aria-label="Zoom in 360 view" className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 font-bold hover:bg-white/25">+</button>
        <button type="button" onClick={onZoomOut} aria-label="Zoom out 360 view" className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10 font-bold hover:bg-white/25">−</button>
        <button type="button" onClick={onResetAngle} aria-label="Reset 360 angle" className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/10 hover:bg-white/25" title="Reset 360° Angle">
          <AppIcon name="rotateCcw" size={11} />
        </button>
        {canOpenLiveTour && chapter.ctaHref && (
          <Link href={chapter.ctaHref} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-slate-900 transition hover:bg-primary hover:text-white">
            <AppIcon name="vrHeadset" size={12} />
            <span>{chapter.ctaLabel ?? 'Open configured tour'}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
