'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { AppIcon } from '@/components/ui/AppIcon';
import { getDestinationVisual } from '@/lib/visuals';
import {
  getLocalClock,
  handleImageError,
  ShowcaseCardModel,
} from '../destinations.model';

export function useNowMinute(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function DraggableMiniPanorama({ image, title }: { image: string; title: string }) {
  const [panPct, setPanPct] = useState(50);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingRef.current = true;
        lastXRef.current = e.clientX;
      }}
      onPointerMove={(e) => {
        if (!draggingRef.current) return;
        const dx = e.clientX - lastXRef.current;
        lastXRef.current = e.clientX;
        setPanPct((p) => Math.max(0, Math.min(100, p - dx * 0.28)));
      }}
      onPointerUp={(e) => {
        draggingRef.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      data-no-swipe="true"
      className="relative h-52 w-full touch-pan-y cursor-grab overflow-hidden rounded-2xl border border-border bg-slate-900 select-none active:cursor-grabbing sm:h-60"
    >
      <img
        src={image}
        alt={title}
        loading="lazy"
        onError={(event) => handleImageError(event, getDestinationVisual(title))}
        draggable={false}
        style={{ objectPosition: `${panPct}% 50%` }}
        className="h-full w-full scale-110 object-cover transition-[object-position] duration-75"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
      <div className="pointer-events-none absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-3 py-1 text-[10px] font-bold text-white backdrop-blur-md">
        <AppIcon name="video360" size={12} className="text-sky-300" />
        <span>Drag Sideways to Pan Preview</span>
      </div>
      <div className="pointer-events-none absolute bottom-2.5 right-3 rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-white backdrop-blur">
        PAN {Math.round(panPct)}%
      </div>
    </div>
  );
}

export function PerspectiveDestinationCard({
  card,
  selected,
  now,
  onSelect,
  onPrefetch,
  onCancelPrefetch,
}: {
  card: ShowcaseCardModel;
  selected: boolean;
  now: Date;
  onSelect: () => void;
  onPrefetch: () => void;
  onCancelPrefetch: () => void;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 7, gx: (nx + 0.5) * 100, gy: (ny + 0.5) * 100 });
  };

  return (
    <motion.div
      layout="position"
      style={{ perspective: '1100px' }}
      onPointerEnter={onPrefetch}
      onPointerLeave={() => { setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 }); onCancelPrefetch(); }}
      onPointerMove={handlePointerMove}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(); } }}
        style={{ transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`, transition: 'transform 180ms ease-out' }}
        className={`group relative aspect-[4/3.4] cursor-pointer overflow-hidden rounded-2xl border bg-slate-900 shadow-sm outline-none transition-shadow ${
          selected ? 'border-primary ring-4 ring-primary/25 shadow-xl' : 'border-border hover:border-primary/50 hover:shadow-xl'
        }`}
      >
        {card.image ? (
          <img src={card.image} alt={card.title} loading="lazy" onError={(e) => handleImageError(e, getDestinationVisual(card.slug || card.title))} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-emerald-950 via-slate-900 to-amber-950" aria-label={`${card.title} media pending`}>
            <AppIcon name="globe" size={42} className="text-white/35" />
          </div>
        )}
        <div aria-hidden="true" style={{ background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.22), transparent 55%)` }} className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent" />
        <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/60 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md tabular-nums">
            <AppIcon name="clock" size={10} className="text-sky-300" />
            {getLocalClock(card.timezone, now)}
          </span>
          {card.isTrending && <span className="rounded-full bg-primary px-2 py-1 text-[10px] font-bold uppercase text-white shadow-sm">Live 360°</span>}
        </div>
        <div className="absolute right-3.5 top-3.5 flex items-center gap-1.5">
          <button type="button" onClick={(e) => { e.stopPropagation(); onSelect(); }} aria-label={`Quick inspect ${card.title}`} title={selected ? 'Close View Box' : 'Open Interactive View Box'} className={`flex h-9 w-9 items-center justify-center rounded-full shadow-md transition ${selected ? 'bg-primary text-white' : 'bg-white/95 text-slate-900 hover:bg-primary hover:text-white'}`}>
            <AppIcon name={selected ? 'x' : 'eye'} size={14} />
          </button>
          <Link href={card.href} onClick={(e) => e.stopPropagation()} aria-label={`Visit ${card.title}`} title="Open Full Destination Page" className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-md transition hover:bg-primary hover:text-white">
            <AppIcon name="arrowRight" size={14} />
          </Link>
        </div>
        <div className="absolute inset-x-4 bottom-4 text-white">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300"><AppIcon name="mapPin" size={11} />{card.location}</span>
          <h3 className="mt-0.5 text-base font-extrabold tracking-tight">{card.title}</h3>
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-200">{card.summary}</p>
        </div>
      </div>
    </motion.div>
  );
}
