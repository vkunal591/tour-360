'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHome = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader heroOverlay={isHome} />
      <main className="flex-1">{children}</main>
      <SiteFooter showCtaBanner />
    </div>
  );
}
