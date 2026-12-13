'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { isPublicHrefEnabled, usePublicSiteConfig } from '@/lib/siteConfig';
import { AppIcon, WebIconName } from '@/components/ui/AppIcon';

const PORTAL_SUBNAV: Array<{ href: string; label: string; icon: WebIconName }> = [
  { href: '/bookings', label: 'My Bookings', icon: 'calendar' },
  { href: '/bookings/new', label: 'Arrange Custom Tour', icon: 'plus' },
  { href: '/orders', label: 'Orders & Cart', icon: 'package' },
  { href: '/support', label: 'Concierge Support', icon: 'headphones' },
  { href: '/destinations', label: 'Destinations', icon: 'globe' },
  { href: '/marketplace', label: 'Marketplace', icon: 'store' },
];

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: siteConfig } = usePublicSiteConfig();
  const visibleNavItems = PORTAL_SUBNAV.filter((item) => {
    return isPublicHrefEnabled(siteConfig?.features, item.href);
  });

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader />
      <div className="border-b border-border bg-elevated/80">
        <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6">
          {visibleNavItems.map((item) => {
            const active =
              item.href === '/bookings'
                ? pathname === '/bookings'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'bg-primary text-on-primary shadow-sm'
                    : 'border border-border bg-surface text-text-secondary hover:border-primary/40 hover:text-primary'
                }`}
              >
                <AppIcon name={item.icon} size={13} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <SiteFooter showCtaBanner={false} />
    </div>
  );
}
