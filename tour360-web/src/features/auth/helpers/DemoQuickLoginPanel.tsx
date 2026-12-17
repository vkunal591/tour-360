'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';
import { DEV_CUSTOMER_ACCOUNTS, DevCustomerAccount } from '../auth.model';

interface DemoQuickLoginPanelProps {
  isBusy: boolean;
  onQuickLogin: (account: DevCustomerAccount) => void;
}

export function DemoQuickLoginPanel({ isBusy, onQuickLogin }: DemoQuickLoginPanelProps) {
  return (
    <div className="mb-6 rounded-2xl border border-primary/25 bg-primary-soft/55 p-3.5">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">
          <AppIcon name="shieldCheck" size={14} />
          Quick Demo Sign-In
        </span>
        <span className="rounded-full bg-surface px-2.5 py-0.5 font-mono text-[10px] font-semibold text-text-muted">
          Dev / Seeded
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {DEV_CUSTOMER_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            disabled={isBusy}
            onClick={() => onQuickLogin(account)}
            className="rounded-xl border border-border bg-surface px-3 py-2 text-left transition hover:border-primary/45 hover:bg-elevated disabled:opacity-50"
          >
            <p className="text-xs font-bold text-text-primary">{account.label}</p>
            <p className="truncate font-mono text-[10px] text-text-muted">{account.email}</p>
            <p className="mt-0.5 text-[10px] text-text-secondary">{account.note}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
