'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { usePublicSiteConfig } from '@/lib/siteConfig';

export interface OrbitalReviewItem {
  id: string;
  targetType: string;
  rating: number;
  comment: string;
  customer?: { fullName: string };
}

const FALLBACK_TOUR_REVIEWS: OrbitalReviewItem[] = [
  {
    id: 'rev-1',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'Our family explored the sunrise Taj courtyard together from Toronto—our local historian answered every question in real time.',
    customer: { fullName: 'Nadia Patel' },
  },
  {
    id: 'rev-2',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'Zero motion lag inside WebXR. Being able to request an extra courtyard photography stop before confirming was seamless.',
    customer: { fullName: 'Marco Bellini' },
  },
  {
    id: 'rev-3',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'My parents walked Amber Fort in Hindi from London while my daughter followed in English on her headset.',
    customer: { fullName: 'Rohan Sharma' },
  },
  {
    id: 'rev-4',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'The Rome Colosseum underground walk felt far richer than any pre-recorded video—true live two-way audio.',
    customer: { fullName: 'Claire Dubois' },
  },
  {
    id: 'rev-5',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'Clear timezone conversion, verified branch guide profile, and instant VR handoff pairing in under 30 seconds.',
    customer: { fullName: 'Kenji Sato' },
  },
  {
    id: 'rev-6',
    targetType: 'tour_package',
    rating: 5,
    comment:
      'Booked a corporate group session for 12 colleagues across 3 timezones—flawless host orchestration.',
    customer: { fullName: 'Sarah Jenkins' },
  },
];

const FALLBACK_CRAFT_REVIEWS: OrbitalReviewItem[] = [
  {
    id: 'crev-1',
    targetType: 'product',
    rating: 5,
    comment:
      'Purchased the Agra Pietra Dura Marble Box right after our live 360° tour—arrived packed cleanly from the local branch.',
    customer: { fullName: 'Elena Rossi' },
  },
  {
    id: 'crev-2',
    targetType: 'product',
    rating: 5,
    comment:
      'The Jaipur block-printed silk scarf colors look identical to the artisan dye workshop our guide showed on stream.',
    customer: { fullName: 'Ananya Verma' },
  },
  {
    id: 'crev-3',
    targetType: 'product',
    rating: 5,
    comment:
      'Knowing the carved travertine medallion came directly from the Rome guild workshop makes it a genuine keepsake.',
    customer: { fullName: 'David Brooks' },
  },
  {
    id: 'crev-4',
    targetType: 'product',
    rating: 5,
    comment:
      'Bought the linen VR optic viewer for my grandmother—super lightweight and zero setup friction.',
    customer: { fullName: 'Mei Lin' },
  },
  {
    id: 'crev-5',
    targetType: 'product',
    rating: 5,
    comment:
      'Escrowed multi-currency checkout in USD with instant carrier tracking inside Orders.',
    customer: { fullName: 'Oliver Grant' },
  },
  {
    id: 'crev-6',
    targetType: 'product',
    rating: 5,
    comment:
      'Authentic craftsmanship with clear branch origin details on every product card.',
    customer: { fullName: 'Priya Nair' },
  },
];

function inferHubTag(comment: string): string {
  const low = comment.toLowerCase();
  if (low.includes('taj') || low.includes('agra') || low.includes('pietra')) return 'Agra Hub';
  if (low.includes('jaipur') || low.includes('amber')) return 'Jaipur Hub';
  if (low.includes('rome') || low.includes('colosseum') || low.includes('travertine')) {
    return 'Rome Hub';
  }
  return 'Global Explorer';
}

function getCircularOffset(index: number, active: number, length: number): number {
  if (length <= 1) return 0;
  let d = (index - active) % length;
  if (d > length / 2) d -= length;
  if (d < -length / 2) d += length;
  return d;
}

/**
 * Curved 3D Orbital Stage & Spotlight Telemetry Bar for Testimonials (Idea 3).
 * Swipes/drags horizontally (>35px), orbits smoothly with 3D Z-depth + rotateY curves,
 * and binds active reviewer telemetry below the stage.
 */
export function TestimonialsOrbitalStage({
  reviews,
}: {
  reviews: OrbitalReviewItem[];
}) {
  const { data: siteConfig } = usePublicSiteConfig();
  const features = siteConfig?.features;
  const [reviewTab, setReviewTab] = useState<'tour_package' | 'product'>('tour_package');
  const [activeIdx, setActiveIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const dragStartXRef = useRef<number | null>(null);
  const effectiveReviewTab =
    reviewTab === 'tour_package' && !features?.tourBookings
      ? 'product'
      : reviewTab === 'product' && !features?.marketplace
        ? 'tour_package'
        : reviewTab;

  const visibleReviews = useMemo(() => {
    const matched = reviews.filter((r) => r.targetType === effectiveReviewTab);
    return matched.slice(0, 6);
  }, [reviews, effectiveReviewTab]);

  const safeIdx = Math.min(activeIdx, Math.max(0, visibleReviews.length - 1));
  const activeReview = visibleReviews[safeIdx] ?? visibleReviews[0];

  const avgRating = useMemo(() => {
    if (visibleReviews.length === 0) return '—';
    const avg = visibleReviews.reduce((s, r) => s + r.rating, 0) / visibleReviews.length;
    return avg.toFixed(1);
  }, [visibleReviews]);

  // Gentle auto-orbit unless paused by hover, drag, or reduced motion
  useEffect(() => {
    if (isPaused || visibleReviews.length <= 1) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((i) => (i + 1) % visibleReviews.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused, visibleReviews.length]);

  const stepOrbit = (dir: -1 | 1) => {
    if (visibleReviews.length === 0) return;
    setActiveIdx((i) => (i + dir + visibleReviews.length) % visibleReviews.length);
    setIsPaused(true);
  };

  if (!siteConfig || (!features?.tourBookings && !features?.marketplace) || visibleReviews.length === 0) return null;

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="mx-auto max-w-7xl overflow-hidden px-4 sm:px-6"
    >
      <SectionHeading
        watermark="TESTIMONIALS"
        title="What Explorers & Collectors Say"
        subtitle="Swipe or spin the 3D orbital stage to read verified stories from services available on this site."
      />

      {/* Category Switcher Pills */}
      <div className="mt-5 flex justify-center">
        <div className="inline-flex rounded-full border border-border bg-elevated p-1 text-xs font-bold">
          {features.tourBookings && <button
            type="button"
            onClick={() => {
              setReviewTab('tour_package');
              setActiveIdx(0);
            }}
            className={`rounded-full px-5 py-1.5 transition ${
              effectiveReviewTab === 'tour_package'
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Virtual Tour Guests
          </button>}
          {features.marketplace && <button
            type="button"
            onClick={() => {
              setReviewTab('product');
              setActiveIdx(0);
            }}
            className={`rounded-full px-5 py-1.5 transition ${
              effectiveReviewTab === 'product'
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            Artisan Craft Buyers
          </button>}
        </div>
      </div>

      {/* Curved 3D Orbital Card Deck */}
      <div
        role="region"
        tabIndex={0}
        aria-label="3D Orbital Testimonials Stage"
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') stepOrbit(-1);
          if (e.key === 'ArrowRight') stepOrbit(1);
        }}
        onPointerDown={(e) => {
          dragStartXRef.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (dragStartXRef.current === null) return;
          const dx = e.clientX - dragStartXRef.current;
          dragStartXRef.current = null;
          if (dx > 35) stepOrbit(-1);
          else if (dx < -35) stepOrbit(1);
        }}
        onPointerCancel={() => {
          dragStartXRef.current = null;
        }}
        style={{ perspective: '1200px' }}
        className="relative mx-auto mt-8 flex h-[310px] w-full cursor-grab items-center justify-center outline-none select-none active:cursor-grabbing sm:h-[300px]"
      >
        {visibleReviews.map((rev, idx) => {
          const offset = getCircularOffset(idx, safeIdx, visibleReviews.length);
          const abs = Math.abs(offset);
          const isCenter = offset === 0;
          const hidden = abs > 2;

          // Compute curved 3D orbital geometry
          const translateX = offset === 0 ? 0 : offset * (abs === 1 ? 255 : 225);
          const translateZ = offset === 0 ? 55 : abs === 1 ? -65 : -170;
          const rotateY = offset === 0 ? 0 : offset > 0 ? -18 - (abs - 1) * 10 : 18 + (abs - 1) * 10;
          const scale = isCenter ? 1 : abs === 1 ? 0.88 : 0.76;
          const opacity = hidden ? 0 : isCenter ? 1 : abs === 1 ? 0.85 : 0.45;
          const name = rev.customer?.fullName ?? 'Tour360 Explorer';
          const hubTag = inferHubTag(rev.comment);

          return (
            <div
              key={rev.id}
              onClick={() => {
                if (!isCenter && !hidden) {
                  setActiveIdx(idx);
                  setIsPaused(true);
                }
              }}
              style={{
                transform: `translate3d(${translateX}px, 0, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                opacity,
                zIndex: 30 - abs * 10,
                pointerEvents: hidden ? 'none' : 'auto',
                transition: 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 400ms ease',
              }}
              className={`absolute flex h-[265px] w-[300px] flex-col justify-between rounded-3xl border p-5 sm:h-[255px] sm:w-[390px] sm:p-6 ${
                isCenter
                  ? 'border-primary bg-surface shadow-2xl ring-2 ring-primary/15'
                  : 'cursor-pointer border-border bg-elevated shadow-md hover:border-primary/45'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating }).map((_, starIdx) => (
                      <AppIcon key={starIdx} name="star" size={14} />
                    ))}
                  </div>
                  <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-primary">
                    {hubTag}
                  </span>
                </div>

                <p className="mt-3.5 line-clamp-4 text-xs leading-relaxed text-text-secondary sm:text-sm">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-border pt-3.5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-xs font-bold text-white shadow-sm">
                    {name.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <p className="text-xs font-extrabold text-text-primary">{name}</p>
                    <p className="text-[11px] text-text-muted">
                      {effectiveReviewTab === 'tour_package'
                        ? 'Verified Tour360 Guest'
                        : 'Verified Craft Collector'}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold text-text-muted tabular-nums">
                  0{idx + 1}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Persistent Spotlight Telemetry & Orbit Control Bar */}
      <div className="mx-auto mt-4 flex max-w-4xl flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3 shadow-sm sm:px-5">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-mono font-bold text-amber-600 dark:text-amber-400">
            <AppIcon name="star" size={12} /> {avgRating}
          </span>
          <span className="text-text-secondary">
            Spotlight:{' '}
            <strong className="text-text-primary">
              {activeReview?.customer?.fullName ?? 'Tour360 Explorer'}
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepOrbit(-1)}
            aria-label="Previous testimonial"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-elevated text-text-primary transition hover:border-primary hover:text-primary"
          >
            <AppIcon name="chevronLeft" size={14} />
          </button>

          <div className="flex items-center gap-1.5 px-1">
            {visibleReviews.map((rev, idx) => (
              <button
                key={`dot-${rev.id}`}
                type="button"
                aria-label={`Focus testimonial ${idx + 1}`}
                onClick={() => {
                  setActiveIdx(idx);
                  setIsPaused(true);
                }}
                className={`h-2 rounded-full transition-all ${
                  safeIdx === idx ? 'w-5 bg-primary' : 'w-2 bg-border hover:bg-primary/40'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => stepOrbit(1)}
            aria-label="Next testimonial"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-hover"
          >
            <AppIcon name="chevronRight" size={14} />
          </button>
        </div>

        <Link
          href={effectiveReviewTab === 'tour_package' ? '/bookings/new' : '/marketplace'}
          className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary-soft px-3.5 py-1.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white"
        >
          <span>
            {effectiveReviewTab === 'tour_package' ? 'Book Your Walk' : 'Explore Craft Guilds'}
          </span>
          <AppIcon name="arrowRight" size={12} />
        </Link>
      </div>
    </section>
  );
}
