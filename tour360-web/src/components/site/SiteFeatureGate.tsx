'use client';

import React from 'react';
import Link from 'next/link';
import type { SiteFeatureFlags } from '@tour360/shared-contracts';
import { usePublicSiteConfig } from '@/lib/siteConfig';

export function SiteFeatureGate({
  feature,
  children,
}: {
  feature: keyof SiteFeatureFlags;
  children: React.ReactNode;
}) {
  const { data: config, isPending, isError } = usePublicSiteConfig();
  if (isPending) {
    return <div className="mx-auto h-56 max-w-3xl animate-pulse rounded-2xl bg-elevated" />;
  }
  if (!isError && config?.features[feature]) return <>{children}</>;

  return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-border bg-surface px-6 py-12 text-center">
      <h1 className="text-xl font-bold text-text-primary">This feature is temporarily unavailable</h1>
      <p className="mt-2 text-sm text-text-secondary">
        The site administrator has temporarily turned this section off. Existing bookings and orders remain available from your account.
      </p>
      <Link href="/" className="mt-5 inline-flex rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-on-primary">
        Return to Tour360
      </Link>
    </section>
  );
}
