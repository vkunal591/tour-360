'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import { usePublicSiteConfig } from '@/lib/siteConfig';
import { useToastStore } from '@/store/useToastStore';

export function SiteFooter({ showCtaBanner = true }: { showCtaBanner?: boolean }) {
  const pushToast = useToastStore((s) => s.pushToast);
  const [email, setEmail] = useState('');
  const { data: siteConfig } = usePublicSiteConfig();

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    pushToast({
      variant: 'success',
      message: 'Subscribed to Tour360 seasonal live destinations & craft dispatches.',
    });
    setEmail('');
  };

  return (
    <div className="relative z-10">
      {/* Reference Pre-Footer Atmospheric Mountain Vista Email Banner */}
      {showCtaBanner && siteConfig?.features.promotions && (
        <section className="relative overflow-hidden border-t border-border bg-elevated">
          <img
            src="/images/cta-snow-vista.jpg"
            alt="Global scenic mountain horizon"
            className="absolute inset-0 h-full w-full object-cover opacity-35 dark:opacity-20"
          />
          <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6">
            <h2 className="font-display text-3xl font-extrabold uppercase tracking-tight text-text-primary sm:text-5xl">
              Start Your Live Exploration
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-xs text-text-secondary sm:text-sm">
              Receive announcements when local branch guides schedule new sunrise 360° streams or
              release destination-linked artisan crafts.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="mx-auto mt-6 flex max-w-md items-center gap-2 rounded-full border border-border bg-surface p-1.5 shadow-lg"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address..."
                className="min-w-0 flex-1 bg-transparent px-4 py-2 text-xs text-text-primary outline-none placeholder:text-text-muted"
              />
              <button
                type="submit"
                className="shrink-0 rounded-full bg-accent px-5 py-2 text-xs font-bold text-on-accent transition hover:opacity-90"
              >
                Get Updates
              </button>
            </form>
          </div>
        </section>
      )}

      {/* Reference Deep Onyx Black Footer with Giant Bottom Watermark */}
      <footer className="relative overflow-hidden bg-footer text-slate-300">
        <div className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="space-y-3">
              <Link href="/" className="inline-flex items-center gap-2.5 text-white">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary">
                  <AppIcon name="compass" size={16} />
                </span>
                <span className="font-display text-xl font-extrabold uppercase tracking-tight">
                  Tour360
                </span>
              </Link>
              <p className="text-xs leading-relaxed text-slate-400">
                Global virtual tourism &amp; place-linked artisan commerce powered by verified regional
                guides in 2D, 360° &amp; WebXR.
              </p>
            </div>

            {(siteConfig?.footerGroups ?? []).map((group) => (
              <div key={group.id}>
                <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                  {group.label}
                </h3>
                <ul className="mt-3 space-y-2 text-xs text-slate-400">
                  {group.links.map((link) => (
                    <li key={link.id}>
                      <Link href={link.href} className="hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-slate-500">
            <span>© {new Date().getFullYear()} Tour360 Global Platform. All rights reserved.</span>
            <span>Live 2D / 360° / WebXR · Escrowed Multi-Currency Commerce</span>
          </div>
        </div>

        {/* Giant Architectural Watermark Anchored Across Footer Bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden text-center font-display text-[5.2rem] font-extrabold uppercase leading-[0.8] tracking-[0.08em] text-white/[0.06] sm:text-[9rem] md:text-[12rem]"
        >
          TOUR360
        </div>
      </footer>
    </div>
  );
}
