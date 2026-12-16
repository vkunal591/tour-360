'use client';

import React from 'react';
import Link from 'next/link';
import type { PublicSiteNavLink } from '@tour360/shared-contracts';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';

export interface HeaderNavGroup {
  key: string;
  label: string;
  href: string;
  children: PublicSiteNavLink[];
}

export function SiteHeaderDesktopNav({
  navGroups,
  pathname,
  openMenu,
  isTransparentHeroBar,
  onSetOpenMenu,
}: {
  navGroups: HeaderNavGroup[];
  pathname: string;
  openMenu: string | null;
  isTransparentHeroBar: boolean;
  onSetOpenMenu: (key: string | null) => void;
}) {
  return (
    <nav
      aria-label="Primary navigation"
      className={`hidden items-center gap-1 rounded-full p-1 transition lg:flex ${
        isTransparentHeroBar
          ? 'border border-white/35 bg-white/20 backdrop-blur-md'
          : 'border border-border bg-elevated/85'
      }`}
    >
      {navGroups.map((grp) => {
        const isActive =
          pathname === grp.href.split('?')[0] ||
          grp.children.some((c) => pathname === c.href.split('?')[0]);
        const isOpen = openMenu === grp.key;
        return (
          <div
            key={grp.key}
            className="relative"
            onMouseEnter={() => onSetOpenMenu(grp.key)}
            onMouseLeave={() => onSetOpenMenu(null)}
          >
            <button
              type="button"
              onClick={() => onSetOpenMenu(isOpen ? null : grp.key)}
              aria-expanded={isOpen}
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                isTransparentHeroBar
                  ? isOpen ? 'bg-white text-slate-900 shadow-sm' : 'text-white hover:bg-white/20'
                  : isActive || isOpen ? 'bg-primary text-on-primary shadow-sm' : 'text-text-secondary hover:bg-surface hover:text-text-primary'
              }`}
            >
              <span>{grp.label}</span>
              <AppIcon name="chevronDown" size={12} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
              <div className="absolute left-0 top-full z-50 w-76 pt-2">
                <div className="w-72 rounded-2xl border border-border bg-surface p-2 text-text-primary shadow-2xl">
                  {grp.children.map((child) => (
                    <Link key={child.id} href={child.href} className="flex items-start gap-3 rounded-xl p-2.5 transition hover:bg-primary-soft">
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                        {child.icon && <AppIcon name={child.icon as WebIconName} size={14} />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-text-primary">{child.label}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-text-muted">{child.description}</p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
