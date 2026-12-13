'use client';

import React from 'react';

interface SectionHeadingProps {
  watermark: string;
  title: string;
  subtitle?: string;
  align?: 'center' | 'left';
}

export function SectionHeading({
  watermark,
  title,
  subtitle,
  align = 'center',
}: SectionHeadingProps) {
  const centered = align === 'center';
  return (
    <div className={`relative isolate py-3 ${centered ? 'text-center' : 'text-left'}`}>
      <span
        aria-hidden="true"
        className="pointer-events-none block select-none font-display text-5xl font-extrabold uppercase tracking-[0.06em] text-slate-900/[0.045] dark:text-white/[0.05] sm:text-7xl md:text-[5.25rem] leading-none"
      >
        {watermark}
      </span>
      <div
        className={`relative -mt-6 sm:-mt-9 ${centered ? 'mx-auto max-w-2xl' : 'max-w-xl'}`}
      >
        <h2 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl md:text-4xl">
          {title}
        </h2>
        {subtitle && (
          <p className="mx-auto mt-2 max-w-xl text-xs leading-relaxed text-text-muted sm:text-sm">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
}
