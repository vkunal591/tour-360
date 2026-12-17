'use client';

import React from 'react';
import { publicSiteConfigSchema, type PublicSiteConfig } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { useSiteConfigHistoryQuery } from '../siteSettings.api';

export function SiteConfigHistoryDialog({
  open,
  accessToken,
  onClose,
  onRestoreDraft,
}: {
  open: boolean;
  accessToken: string | null;
  onClose: () => void;
  onRestoreDraft: (draft: PublicSiteConfig) => void;
}) {
  const { data: entries = [], isLoading, isError, refetch } = useSiteConfigHistoryQuery(accessToken, open);

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      variant="drawer"
      size="md"
      icon="clock"
      title="Revision history"
      subtitle="Restore a previous published revision into your pending draft without auto-publishing."
    >
      <div className="space-y-3">
        {isLoading && <div className="h-40 animate-pulse rounded-2xl bg-elevated" />}
        {isError && (
          <div className="flex items-center justify-between rounded-xl border border-danger/30 bg-danger-bg px-3.5 py-2.5 text-xs text-danger">
            <span>Failed to load revision history.</span>
            <button type="button" onClick={() => void refetch()} className="font-bold underline">Retry</button>
          </div>
        )}
        {!isLoading && !isError && entries.length === 0 && (
          <p className="rounded-2xl border border-border/70 bg-elevated/40 p-4 text-xs text-text-muted">
            No saved configuration revisions found yet. Publish a change to record the first revision.
          </p>
        )}
        {entries.map((entry, idx) => {
          const parsed = publicSiteConfigSchema.safeParse(entry.diff?.after);
          const summary = parsed.success
            ? `${parsed.data.hero.banners.length} banners · ${(parsed.data.homepageSections ?? []).length} sections · ${Object.values(parsed.data.features).filter(Boolean).length} features on`
            : 'Legacy snapshot format';

          return (
            <div key={entry.id} className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-text-primary">
                      {new Date(entry.createdAtUtc).toLocaleString()}
                    </span>
                    {idx === 0 && (
                      <span className="rounded-full bg-success-bg px-2 py-0.5 text-[10px] font-bold text-success">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-text-muted">
                    {entry.actorRole} · {summary}
                  </p>
                </div>
                <AppButton
                  variant="secondary"
                  icon="rotateCcw"
                  disabled={!parsed.success}
                  onClick={() => {
                    if (!parsed.success) return;
                    onRestoreDraft(parsed.data);
                    onClose();
                  }}
                >
                  Restore draft
                </AppButton>
              </div>
            </div>
          );
        })}
      </div>
    </ResponsiveDialog>
  );
}
