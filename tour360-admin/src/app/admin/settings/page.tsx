'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface PricingConfig {
  defaultPlatformBps: number;
  franchisePlatformBps: number;
  gstPercent: number;
  gatewayStatus?: {
    razorpayConfigured: boolean;
    stripeConfigured: boolean;
  };
}

export default function AdminSettingsPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);

  const [defaultPlatformBps, setDefaultPlatformBps] = useState(1500);
  const [franchisePlatformBps, setFranchisePlatformBps] = useState(2000);
  const [gstPercent, setGstPercent] = useState(18);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['admin', 'settings', 'pricing'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<PricingConfig>(ENDPOINTS.ADMIN.SETTINGS_PRICING)).data,
  });

  useEffect(() => {
    if (data) {
      setDefaultPlatformBps(Number(data.defaultPlatformBps ?? 1500));
      setFranchisePlatformBps(Number(data.franchisePlatformBps ?? 2000));
      setGstPercent(Number(data.gstPercent ?? 18));
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      await apiClient.put(ENDPOINTS.ADMIN.SETTINGS_PRICING, {
        defaultPlatformBps,
        franchisePlatformBps,
        gstPercent,
      });
    },
    onSuccess: () => {
      pushToast({
        variant: 'success',
        message: 'Central pricing markup and tax settings persisted to PostgreSQL.',
      });
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Pricing Markup, Payment Gateways &amp; Platform Settings
        </h1>
        <p className="text-xs text-text-muted">
          Configure Head Office commission basis points, Razorpay/Stripe gateway routing, and global portal settings.
        </p>
      </div>

      {isError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger-bg px-4 py-3 text-xs text-danger">
          <span>Unable to load live pricing config ({getErrorMessage(error)}). Saving is disabled until loaded.</span>
          <button type="button" onClick={() => void refetch()} className="font-bold underline">Retry</button>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-xs"
        >
          <h2 className="text-sm font-bold text-text-primary">
            Markup &amp; Commission Split Rules
          </h2>
          <div>
            <label className="block text-xs font-medium text-text-secondary">
              Company-Owned Branch Platform Fee (Basis Points, 1500 = 15%)
            </label>
            <input
              type="number"
              min={0}
              max={9000}
              value={defaultPlatformBps}
              onChange={(e) => setDefaultPlatformBps(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary">
              Franchise Default Platform Fee (Basis Points, 2000 = 20%)
            </label>
            <input
              type="number"
              min={0}
              max={9000}
              value={franchisePlatformBps}
              onChange={(e) => setFranchisePlatformBps(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary">
              Default Domestic Tax / GST Rate (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={gstPercent}
              onChange={(e) => setGstPercent(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm text-text-primary outline-none focus:border-primary"
            />
          </div>
          <button
            type="submit"
            disabled={saveMutation.isPending || isLoading || isError}
            className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50"
          >
            {saveMutation.isPending ? 'Saving...' : 'Save Pricing Configuration'}
          </button>
        </form>

        <div className="space-y-4 rounded-xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="text-sm font-bold text-text-primary">
            Centralised Payment Gateways
          </h2>
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-semibold text-text-primary">Razorpay (INR Domestic)</p>
              <p className="text-xs text-text-muted">
                {data?.gatewayStatus?.razorpayConfigured
                  ? 'HMAC-SHA256 webhook verification & idempotent capture configured'
                  : 'Webhook/key env secret missing — set RAZORPAY_KEY_SECRET or RAZORPAY_WEBHOOK_SECRET'}
              </p>
            </div>
            <StatusBadge status={data?.gatewayStatus?.razorpayConfigured ? 'active' : 'pending'} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border p-3.5">
            <div>
              <p className="text-sm font-semibold text-text-primary">Stripe (USD / EUR / GBP / JPY)</p>
              <p className="text-xs text-text-muted">
                {data?.gatewayStatus?.stripeConfigured
                  ? 'Multi-currency minor-unit checkout & webhook secret configured'
                  : 'Stripe webhook/API secret missing — set STRIPE_WEBHOOK_SECRET or STRIPE_SECRET_KEY'}
              </p>
            </div>
            <StatusBadge status={data?.gatewayStatus?.stripeConfigured ? 'active' : 'pending'} />
          </div>
        </div>
      </div>
    </div>
  );
}
