'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { KpiStatCard } from '@/components/dashboard/KpiStatCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { DetailGrid } from '@/components/ui/DetailGrid';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';

interface BranchProfilePayload {
  id: string;
  branchCode: string;
  name: string;
  ownershipType: string;
  address: string;
  timezone: string;
  supportedLanguages: string[];
  status: string;
  createdAtUtc: string;
  country?: { name: string; isoCode?: string | null };
  state?: { name: string };
  city?: { name: string };
  franchise?: {
    legalEntityName: string;
    renewalStatus: string;
    complianceScore: number;
    platformShareBps: number;
    franchiseShareBps: number;
    franchiseFeeMinor: number;
    currency: string;
  } | null;
}

export default function BranchProfilePage() {
  const { formatPrice, getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);

  const { data: profile, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['branch', 'profile'],
    enabled: Boolean(accessToken),
    queryFn: async () => (await apiClient.get<BranchProfilePayload>(ENDPOINTS.BRANCH.PROFILE)).data,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-xl bg-surface" />
        <div className="h-64 animate-pulse rounded-xl bg-surface" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-danger/30 bg-danger-bg p-6 text-center text-xs text-danger">
        <p className="font-bold">Failed to load branch profile</p>
        <p className="mt-1">{getErrorMessage(error)}</p>
        <button type="button" onClick={() => void refetch()} className="mt-3 font-bold underline">
          Retry
        </button>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="rounded-xl border border-border bg-surface p-8 text-center">
        <AppIcon name="building" className="mx-auto mb-2 h-8 w-8 text-text-muted" />
        <p className="text-sm font-semibold text-text-primary">No Branch Profile Linked</p>
        <p className="mt-1 text-xs text-text-muted">
          Your current account does not belong to an active branch entity.
        </p>
      </div>
    );
  }

  const locationLabel = [profile.city?.name, profile.state?.name, profile.country?.name]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-text-primary">{profile.name}</h1>
            <StatusBadge status={profile.status} />
          </div>
          <p className="text-xs text-text-muted">
            Branch Code <span className="font-mono">{profile.branchCode}</span> ·{' '}
            {locationLabel || 'Territory Assigned'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiStatCard
          title="Ownership Model"
          value={profile.ownershipType === 'company_owned' ? 'Company Owned' : 'Franchise'}
          deltaText={profile.branchCode}
          icon="building"
          variant="blue"
        />
        <KpiStatCard
          title="Timezone"
          value={profile.timezone}
          deltaText={profile.country?.isoCode ?? 'UTC'}
          icon="clock"
          variant="purple"
        />
        <KpiStatCard
          title="Supported Languages"
          value={String(profile.supportedLanguages.length)}
          deltaText={profile.supportedLanguages.map((l) => l.toUpperCase()).join(', ') || 'EN'}
          icon="languages"
          variant="green"
        />
      </div>

      <div className="rounded-xl border border-border bg-surface p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Operating Details &amp; Territory</h2>
            <p className="text-xs text-text-muted">
              Branch territory bindings are governed by Head Office network administrators.
            </p>
          </div>
          <AppIcon name="mapPin" className="h-5 w-5 text-accent" />
        </div>

        <DetailGrid
          fields={[
            { label: 'Branch Code', value: profile.branchCode },
            { label: 'Branch Name', value: profile.name },
            { label: 'Ownership Type', value: profile.ownershipType.replace('_', ' ') },
            { label: 'Status', value: <StatusBadge status={profile.status} /> },
            { label: 'Country', value: profile.country?.name ?? '—' },
            { label: 'State / Region', value: profile.state?.name ?? '—' },
            { label: 'City', value: profile.city?.name ?? '—' },
            { label: 'Timezone', value: profile.timezone },
            { label: 'Operating Address', value: profile.address },
            {
              label: 'Supported Languages',
              value: profile.supportedLanguages.map((l) => l.toUpperCase()).join(', ') || 'EN',
            },
          ]}
        />
      </div>

      {profile.franchise && (
        <div className="rounded-xl border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">
                Franchise Agreement &amp; Compliance
              </h2>
              <p className="text-xs text-text-muted">
                Active revenue-share terms and SLA compliance standing.
              </p>
            </div>
            <StatusBadge status={profile.franchise.renewalStatus} />
          </div>

          <DetailGrid
            fields={[
              { label: 'Legal Entity', value: profile.franchise.legalEntityName },
              { label: 'Compliance Score', value: `${profile.franchise.complianceScore} / 100` },
              {
                label: 'Platform Revenue Share',
                value: `${(profile.franchise.platformShareBps / 100).toFixed(2)}%`,
              },
              {
                label: 'Branch Revenue Share',
                value: `${(profile.franchise.franchiseShareBps / 100).toFixed(2)}%`,
              },
              {
                label: 'Franchise Fee',
                value: formatPrice(
                  profile.franchise.franchiseFeeMinor,
                  profile.franchise.currency as 'USD' | 'INR' | 'EUR' | 'GBP' | 'AED' | 'JPY',
                ),
              },
              {
                label: 'Renewal Status',
                value: <StatusBadge status={profile.franchise.renewalStatus} />,
              },
            ]}
          />
        </div>
      )}
    </div>
  );
}
