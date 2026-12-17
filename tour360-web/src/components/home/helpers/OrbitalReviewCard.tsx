'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';

export interface OrbitalReviewItem {
  id: string;
  targetType: string;
  rating: number;
  comment: string;
  customer?: { fullName: string };
}

function inferHubTag(comment: string): string {
  const low = comment.toLowerCase();
  if (low.includes('taj') || low.includes('agra') || low.includes('pietra')) return 'Agra Hub';
  if (low.includes('jaipur') || low.includes('amber')) return 'Jaipur Hub';
  if (low.includes('rome') || low.includes('colosseum') || low.includes('travertine')) return 'Rome Hub';
  return 'Global Explorer';
}

export function getCircularOffset(index: number, active: number, length: number): number {
  if (length <= 1) return 0;
  let d = (index - active) % length;
  if (d > length / 2) d -= length;
  if (d < -length / 2) d += length;
  return d;
}

export function OrbitalReviewCard({
  review,
  index,
  offset,
  isTourTab,
  onFocus,
}: {
  review: OrbitalReviewItem;
  index: number;
  offset: number;
  isTourTab: boolean;
  onFocus: () => void;
}) {
  const abs = Math.abs(offset);
  const isCenter = offset === 0;
  const hidden = abs > 2;
  const translateX = offset === 0 ? 0 : offset * (abs === 1 ? 255 : 225);
  const translateZ = offset === 0 ? 55 : abs === 1 ? -65 : -170;
  const rotateY = offset === 0 ? 0 : offset > 0 ? -18 - (abs - 1) * 10 : 18 + (abs - 1) * 10;
  const scale = isCenter ? 1 : abs === 1 ? 0.88 : 0.76;
  const opacity = hidden ? 0 : isCenter ? 1 : abs === 1 ? 0.85 : 0.45;
  const name = review.customer?.fullName ?? 'Tour360 Explorer';

  return (
    <div
      onClick={() => { if (!isCenter && !hidden) onFocus(); }}
      style={{
        transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
        opacity,
        zIndex: 30 - abs * 10,
        pointerEvents: hidden ? 'none' : 'auto',
        transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease',
      }}
      className={`absolute flex h-[265px] w-[300px] flex-col justify-between rounded-3xl border p-5 sm:h-[255px] sm:w-[390px] sm:p-6 ${
        isCenter ? 'border-primary bg-surface shadow-2xl ring-2 ring-primary/15' : 'cursor-pointer border-border bg-elevated shadow-md hover:border-primary/45'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5 text-amber-500">
            {Array.from({ length: review.rating }).map((_, starIdx) => (
              <AppIcon key={starIdx} name="star" size={14} />
            ))}
          </div>
          <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
            {inferHubTag(review.comment)}
          </span>
        </div>
        <p className="mt-3.5 line-clamp-4 text-xs leading-relaxed text-text-secondary sm:text-sm">
          &ldquo;{review.comment}&rdquo;
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-white shadow-sm">
            {name.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="text-xs font-extrabold text-text-primary">{name}</p>
            <p className="text-[11px] text-text-muted">{isTourTab ? 'Verified Tour360 Guest' : 'Verified Craft Collector'}</p>
          </div>
        </div>
        <span className="font-mono text-[11px] font-bold text-text-muted tabular-nums">0{index + 1}</span>
      </div>
    </div>
  );
}
