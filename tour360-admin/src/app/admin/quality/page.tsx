'use client';

import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ENDPOINTS } from '@tour360/shared-contracts';
import { DataTableCard, paginateRows } from '@/components/ui/DataTableCard';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { RowActionMenu } from '@/components/ui/RowActionMenu';
import { apiClient } from '@/lib/api';
import { useAppTranslation } from '@/lib/i18n';
import { useAuthStore } from '@/store/useAuthStore';
import { useToastStore } from '@/store/useToastStore';

interface BranchScorecard {
  branchId: string;
  branchCode: string;
  name: string;
  ownershipType: string;
  country: string;
  city: string;
  verifiedGuideCount: number;
  avgGuidePunctuality: number;
  avgGuideRating: number;
  franchiseId?: string | null;
  complianceScore: number;
  violationCount: number;
}

export default function AdminQualityPage() {
  const { getErrorMessage } = useAppTranslation();
  const accessToken = useAuthStore((s) => s.accessToken);
  const pushToast = useToastStore((s) => s.pushToast);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [violationTarget, setViolationTarget] = useState<BranchScorecard | null>(null);
  const [severity, setSeverity] = useState<'minor' | 'major' | 'critical'>('minor');
  const [violationReason, setViolationReason] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'quality-scorecards'],
    enabled: Boolean(accessToken),
    queryFn: async () =>
      (await apiClient.get<{ branches: BranchScorecard[] }>(ENDPOINTS.ADMIN.QUALITY_SCORECARDS))
        .data,
  });

  const branches = useMemo(() => data?.branches ?? [], [data]);

  const violationMutation = useMutation({
    mutationFn: async () => {
      if (!violationTarget?.franchiseId) return null;
      const penalty = severity === 'critical' ? 20 : severity === 'major' ? 10 : 5;
      await apiClient.post(`/api/v1/admin/franchises/${violationTarget.franchiseId}/violations`, {
        severity,
        reason: violationReason.trim(),
        penaltyPoints: penalty,
      });
      return penalty;
    },
    onSuccess: (penalty) => {
      setViolationTarget(null);
      setViolationReason('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'quality-scorecards'] });
      if (penalty !== null) {
        pushToast({
          variant: 'warning',
          message: `Compliance violation logged (-${penalty} SLA points).`,
        });
      }
    },
    onError: (err) => pushToast({ variant: 'error', message: getErrorMessage(err) }),
  });

  const filtered = useMemo(() => {
    return branches.filter((b) => {
      if (activeTab === 'franchise' && b.ownershipType !== 'franchise') return false;
      if (activeTab === 'company_owned' && b.ownershipType !== 'company_owned') return false;
      const q = searchQuery.trim().toLowerCase();
      return (
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.branchCode.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q)
      );
    });
  }, [branches, activeTab, searchQuery]);

  const paged = paginateRows(filtered, page, pageSize);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-bold text-text-primary sm:text-xl">
          Quality Control &amp; Franchise Compliance Scorecards
        </h1>
        <p className="text-xs text-text-muted">
          Track guide punctuality, customer review scores, and franchise agreement compliance.
        </p>
      </div>

      <DataTableCard
        title="Branch & Franchise Quality Metrics"
        tabs={[
          { key: 'all', label: 'All Units' },
          { key: 'franchise', label: 'Franchises' },
          { key: 'company_owned', label: 'Company-Owned' },
        ]}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        searchPlaceholder="Search branch code, name, or city..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        onReset={() => {
          setActiveTab('all');
          setSearchQuery('');
          setPage(1);
        }}
        isLoading={isLoading}
        totalItems={filtered.length}
        page={page}
        pageSize={pageSize}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      >
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-border bg-elevated/50 text-[11px] font-semibold uppercase text-text-muted">
            <tr>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Ownership</th>
              <th className="px-4 py-3">Verified Guides</th>
              <th className="px-4 py-3">Punctuality</th>
              <th className="px-4 py-3">Avg Rating</th>
              <th className="px-4 py-3">SLA Score</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paged.map((b) => (
              <tr key={b.branchId} className="hover:bg-elevated/40">
                <td className="px-4 py-3">
                  <p className="font-semibold text-text-primary">{b.name}</p>
                  <p className="font-mono text-[11px] text-text-muted">
                    {b.branchCode} · {b.city}, {b.country}
                  </p>
                </td>
                <td className="px-4 py-3 capitalize text-text-secondary">
                  {b.ownershipType.replace('_', ' ')}
                </td>
                <td className="px-4 py-3 font-semibold text-text-primary">{b.verifiedGuideCount}</td>
                <td className="px-4 py-3 font-semibold text-success">{b.avgGuidePunctuality}%</td>
                <td className="px-4 py-3 text-text-primary">{b.avgGuideRating} / 5</td>
                <td className="px-4 py-3">
                  <span className="rounded-full bg-info-bg px-2.5 py-1 text-[11px] font-bold text-info">
                    {b.complianceScore}/100 ({b.violationCount} flags)
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <RowActionMenu
                    actions={[
                      {
                        label: 'Log Franchise Violation',
                        icon: 'shieldAlert',
                        variant: 'danger',
                        hidden: !b.franchiseId,
                        onClick: () => setViolationTarget(b),
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTableCard>

      <ResponsiveDialog
        open={Boolean(violationTarget)}
        onClose={() => setViolationTarget(null)}
        title={`Log Franchise Violation · ${violationTarget?.name ?? ''}`}
        size="sm"
        footer={
          <button
            type="button"
            disabled={!violationReason.trim() || violationMutation.isPending}
            onClick={() => violationMutation.mutate()}
            className="rounded-lg bg-danger px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            {violationMutation.isPending ? 'Recording...' : 'Record SLA Deduction'}
          </button>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="font-semibold text-text-secondary">Severity Level</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as any)}
              className="mt-1 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            >
              <option value="minor">Minor (-5 points)</option>
              <option value="major">Major (-10 points)</option>
              <option value="critical">Critical (-20 points)</option>
            </select>
          </div>
          <div>
            <label className="font-semibold text-text-secondary">Violation Detail</label>
            <textarea
              rows={3}
              value={violationReason}
              onChange={(e) => setViolationReason(e.target.value)}
              placeholder="Describe the observed SLA breach..."
              className="mt-1 w-full rounded-lg border border-border bg-canvas/50 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </ResponsiveDialog>
    </div>
  );
}
