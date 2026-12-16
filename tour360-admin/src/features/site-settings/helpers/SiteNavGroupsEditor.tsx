'use client';

import React from 'react';
import { ICON_NAMES, type PublicSiteConfig, type PublicSiteNavGroup } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import {
  createBlankGroup,
  createBlankLink,
  moveArrayItem,
  updateNavGroup,
  updateNavLink,
} from '../siteSettings.helper';

const INPUT_CLASS =
  'mt-1 w-full rounded-md border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none focus:border-primary';

export function SiteNavGroupsEditor({
  groupKey,
  config,
  onChange,
}: {
  groupKey: 'headerGroups' | 'footerGroups';
  config: PublicSiteConfig;
  onChange: (next: PublicSiteConfig) => void;
}) {
  const groups = config[groupKey];
  const setGroups = (nextGroups: PublicSiteNavGroup[]) => onChange({ ...config, [groupKey]: nextGroups });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-text-primary">{groupKey === 'headerGroups' ? 'Header menu groups' : 'Footer link groups'}</h2>
          <p className="mt-1 text-xs text-text-muted">Links must use a local path, for example /destinations or /marketplace?category=textile.</p>
        </div>
        <AppButton variant="secondary" icon="plus" onClick={() => setGroups([...groups, createBlankGroup()])}>Add group</AppButton>
      </div>

      {groups.map((group, groupIndex) => (
        <section key={group.id} className="border-y border-border py-4">
          <div className="grid gap-3 md:grid-cols-[minmax(120px,0.8fr)_minmax(160px,1fr)_auto] md:items-end">
            <label className="text-[11px] font-semibold text-text-secondary">
              Group label
              <input className={INPUT_CLASS} value={group.label} onChange={(e) => setGroups(updateNavGroup(groups, group.id, { label: e.target.value }))} />
            </label>
            <label className="text-[11px] font-semibold text-text-secondary">
              Group destination
              <input className={INPUT_CLASS} value={group.href} onChange={(e) => setGroups(updateNavGroup(groups, group.id, { href: e.target.value }))} />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary">
                <input type="checkbox" checked={group.enabled} onChange={(e) => setGroups(updateNavGroup(groups, group.id, { enabled: e.target.checked }))} className="h-4 w-4 accent-primary" />
                Visible
              </label>
              <AppButton variant="secondary" size="sm" icon="chevronLeft" title="Move group up" aria-label="Move group up" disabled={groupIndex === 0} onClick={() => setGroups(moveArrayItem(groups, groupIndex, -1))} />
              <AppButton variant="secondary" size="sm" icon="chevronRight" title="Move group down" aria-label="Move group down" disabled={groupIndex === groups.length - 1} onClick={() => setGroups(moveArrayItem(groups, groupIndex, 1))} />
              <AppButton variant="secondary" size="sm" icon="trash" title="Delete group" aria-label="Delete group" onClick={() => setGroups(groups.filter((item) => item.id !== group.id))} />
            </div>
          </div>

          <div className="mt-4 space-y-3 border-l border-border pl-3 sm:pl-5">
            {group.links.map((link, linkIndex) => (
              <div key={link.id} className="grid gap-2 border-b border-border/70 pb-3 last:border-0 md:grid-cols-2 xl:grid-cols-[1fr_1.2fr_1.3fr_130px_100px]">
                <label className="text-[10px] font-semibold text-text-muted">Link label<input className={INPUT_CLASS} value={link.label} onChange={(e) => setGroups(updateNavLink(groups, group.id, link.id, { label: e.target.value }))} /></label>
                <label className="text-[10px] font-semibold text-text-muted">Local path<input className={INPUT_CLASS} value={link.href} onChange={(e) => setGroups(updateNavLink(groups, group.id, link.id, { href: e.target.value }))} /></label>
                {groupKey === 'headerGroups' && (
                  <label className="text-[10px] font-semibold text-text-muted">Description<input className={INPUT_CLASS} value={link.description ?? ''} onChange={(e) => setGroups(updateNavLink(groups, group.id, link.id, { description: e.target.value }))} /></label>
                )}
                {groupKey === 'headerGroups' && (
                  <label className="text-[10px] font-semibold text-text-muted">
                    Icon
                    <select className={INPUT_CLASS} value={link.icon ?? 'globe'} onChange={(e) => setGroups(updateNavLink(groups, group.id, link.id, { icon: e.target.value as (typeof ICON_NAMES)[number] }))}>
                      {ICON_NAMES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                    </select>
                  </label>
                )}
                <div className="flex items-end gap-1.5">
                  <label className="inline-flex h-10 items-center gap-1.5 px-1 text-[10px] font-semibold text-text-muted">
                    <input type="checkbox" checked={link.enabled} onChange={(e) => setGroups(updateNavLink(groups, group.id, link.id, { enabled: e.target.checked }))} className="h-4 w-4 accent-primary" />
                    On
                  </label>
                  <AppButton variant="secondary" size="sm" icon="chevronLeft" iconSize={13} title="Move link up" aria-label="Move link up" disabled={linkIndex === 0} onClick={() => setGroups(updateNavGroup(groups, group.id, { links: moveArrayItem(group.links, linkIndex, -1) }))} />
                  <AppButton variant="secondary" size="sm" icon="chevronRight" iconSize={13} title="Move link down" aria-label="Move link down" disabled={linkIndex === group.links.length - 1} onClick={() => setGroups(updateNavGroup(groups, group.id, { links: moveArrayItem(group.links, linkIndex, 1) }))} />
                  <AppButton variant="secondary" size="sm" icon="trash" iconSize={13} title="Delete link" aria-label="Delete link" onClick={() => setGroups(updateNavGroup(groups, group.id, { links: group.links.filter((l) => l.id !== link.id) }))} />
                </div>
              </div>
            ))}
            <AppButton variant="secondary" icon="plus" iconSize={13} onClick={() => setGroups(updateNavGroup(groups, group.id, { links: [...group.links, createBlankLink(groupKey === 'headerGroups')] }))}>
              Add link
            </AppButton>
          </div>
        </section>
      ))}
    </div>
  );
}
