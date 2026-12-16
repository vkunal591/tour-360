'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import type { HeaderNavGroup } from './SiteHeaderDesktopNav';

export function SiteHeaderMobileMenu({
  user,
  navGroups,
  mobileAccordion,
  onToggleAccordion,
}: {
  user: { fullName: string } | null;
  navGroups: HeaderNavGroup[];
  mobileAccordion: string | null;
  onToggleAccordion: (key: string | null) => void;
}) {
  return (
    <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-border bg-surface px-4 py-4 shadow-2xl lg:hidden">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <LanguageSwitcher />
        <CurrencySwitcher />
        {user ? (
          <Link href="/bookings" className="ml-auto rounded-full border border-border bg-elevated px-3 py-1 text-xs font-semibold text-text-primary">
            {user.fullName}
          </Link>
        ) : (
          <Link href="/login" className="ml-auto rounded-full bg-primary px-4 py-1.5 text-xs font-semibold text-on-primary">
            Sign In
          </Link>
        )}
      </div>

      <div className="space-y-2">
        {navGroups.map((grp) => {
          const expanded = mobileAccordion === grp.key;
          return (
            <div key={grp.key} className="overflow-hidden rounded-xl border border-border">
              <button
                type="button"
                onClick={() => onToggleAccordion(expanded ? null : grp.key)}
                className="flex w-full items-center justify-between bg-elevated px-3.5 py-2.5 text-left text-xs font-bold text-text-primary"
              >
                <span>{grp.label}</span>
                <AppIcon name="chevronDown" size={14} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
              </button>
              {expanded && (
                <div className="divide-y divide-border bg-surface">
                  {grp.children.map((child) => (
                    <Link key={child.id} href={child.href} className="flex items-center gap-2.5 px-3.5 py-2.5 text-xs text-text-secondary hover:bg-primary-soft">
                      {child.icon && <AppIcon name={child.icon as WebIconName} size={14} className="text-primary" />}
                      <span className="font-semibold text-text-primary">{child.label}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
