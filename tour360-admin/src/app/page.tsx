'use client';

import React from 'react';
import Link from 'next/link';
import { AppIcon } from '@/components/ui/AppIcon';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export default function AdminPortalHomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4 py-12">
      <div className="mb-6 flex items-center gap-3">
        <LanguageSwitcher />
        <ThemeSwitcher />
      </div>

      <div className="w-full max-w-2xl space-y-6 rounded-3xl border border-border bg-surface p-8 shadow-sm">
        <div className="space-y-2 text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-info-bg px-3 py-1 text-xs font-semibold text-info">
            <AppIcon name="shieldCheck" size={14} />
            admin.&lt;domain&gt; — Dedicated Operations Subdomain
          </span>
          <h1 className="text-2xl font-bold text-text-primary">
            Tour360 Head Office &amp; Branch Portal
          </h1>
          <p className="text-sm text-text-muted">
            Completely isolated from the public customer website. Select a workspace or sign in as Staff / Branch Administrator.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            href="/admin"
            className="rounded-2xl border border-border bg-canvas p-5 transition hover:border-primary"
          >
            <div className="flex items-center gap-2 text-primary">
              <AppIcon name="shieldCheck" size={20} />
              <h2 className="font-semibold text-text-primary">Head Office Admin</h2>
            </div>
            <p className="mt-1.5 text-xs text-text-muted">
              Dynamic Roles &amp; Permissions, Branch Submission Approvals, Global Catalogue &amp; Finance.
            </p>
          </Link>

          <Link
            href="/branch-panel"
            className="rounded-2xl border border-border bg-canvas p-5 transition hover:border-primary"
          >
            <div className="flex items-center gap-2 text-primary">
              <AppIcon name="building" size={20} />
              <h2 className="font-semibold text-text-primary">Branch &amp; Franchise Panel</h2>
            </div>
            <p className="mt-1.5 text-xs text-text-muted">
              Company-Owned Branch submissions (pending approval), Guide Console &amp; Order Fulfilment.
            </p>
          </Link>
        </div>

        <div className="text-center">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover"
          >
            <AppIcon name="keyRound" size={16} />
            Staff &amp; Admin Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
