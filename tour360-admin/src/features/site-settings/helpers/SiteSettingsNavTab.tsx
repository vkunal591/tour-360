'use client';

import React from 'react';
import { ICON_NAMES, type PublicSiteNavGroup, type PublicSiteNavLink } from '@tour360/shared-contracts';
import { AppButton } from '@/components/ui/AppButton';
import { AppIcon } from '@/components/ui/AppIcon';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { SiteToggle } from './SiteSettingsOverviewTab';

const INPUT_CLASS =
  'w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';
const ICON_BUTTON_CLASS =
  'inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:border-primary hover:bg-primary/5 hover:text-primary disabled:opacity-40';

interface SiteSettingsNavTabProps {
  section: 'header' | 'footer';
  groups: PublicSiteNavGroup[];
  selectedGroup?: PublicSiteNavGroup;
  onAddGroup: () => void;
  onSelectGroup: (id: string) => void;
  onMoveGroup: (index: number, direction: -1 | 1) => void;
  onUpdateGroup: (id: string, patch: Partial<PublicSiteNavGroup>) => void;
  onAddLink: (groupId: string) => void;
  onUpdateLink: (groupId: string, linkId: string, patch: Partial<PublicSiteNavLink>) => void;
  onMoveLink: (groupId: string, linkIndex: number, direction: -1 | 1) => void;
  onRequestDeleteGroup: (group: PublicSiteNavGroup) => void;
  onRequestDeleteLink: (groupId: string, link: PublicSiteNavLink) => void;
}

export function SiteSettingsNavTab({
  section, groups, selectedGroup, onAddGroup, onSelectGroup, onMoveGroup,
  onUpdateGroup, onAddLink, onUpdateLink, onMoveLink, onRequestDeleteGroup, onRequestDeleteLink,
}: SiteSettingsNavTabProps) {
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-text-primary">{section === 'header' ? 'Header navigation' : 'Footer navigation'}</h2>
          <p className="mt-1 text-sm text-text-muted">Create, rename, reorder, activate, and manage every public link group.</p>
        </div>
        <AppButton icon="plus" onClick={onAddGroup}>Add group</AppButton>
      </div>

      <div className="overflow-hidden rounded-3xl border border-border/80 bg-surface shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-elevated/50 text-[10px] font-extrabold uppercase tracking-wider text-text-muted">
            <tr><th className="px-5 py-4">Group</th><th className="px-5 py-4">Destination</th><th className="px-5 py-4">Links</th><th className="px-5 py-4">Status</th><th className="px-5 py-4 text-right">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {groups.map((group, idx) => (
              <tr key={group.id} className={`transition hover:bg-primary/[0.025] ${selectedGroup?.id === group.id ? 'bg-primary/[0.035]' : ''}`}>
                <td className="px-5 py-4">
                  <button type="button" onClick={() => onSelectGroup(group.id)} className="text-left">
                    <p className="font-bold text-text-primary hover:text-primary">{group.label}</p>
                    <p className="mt-1 text-[11px] text-text-muted">{group.id}</p>
                  </button>
                </td>
                <td className="px-5 py-4 font-mono text-xs text-text-secondary">{group.href}</td>
                <td className="px-5 py-4 text-xs text-text-muted">{group.links.length} links</td>
                <td className="px-5 py-4"><StatusBadge status={group.enabled ? 'active' : 'suspended'} /></td>
                <td className="px-5 py-4">
                  <div className="flex justify-end gap-1.5">
                    <button type="button" title="Move group up" aria-label="Move group up" disabled={idx === 0} onClick={() => onMoveGroup(idx, -1)} className={ICON_BUTTON_CLASS}><AppIcon name="chevronLeft" size={14} /></button>
                    <button type="button" title="Move group down" aria-label="Move group down" disabled={idx === groups.length - 1} onClick={() => onMoveGroup(idx, 1)} className={ICON_BUTTON_CLASS}><AppIcon name="chevronRight" size={14} /></button>
                    <button type="button" title="Edit group" aria-label="Edit group" onClick={() => onSelectGroup(group.id)} className={ICON_BUTTON_CLASS}><AppIcon name="sliders" size={14} /></button>
                    <button type="button" title={group.enabled ? 'Deactivate group' : 'Activate group'} aria-label={group.enabled ? 'Deactivate group' : 'Activate group'} onClick={() => onUpdateGroup(group.id, { enabled: !group.enabled })} className={ICON_BUTTON_CLASS}><AppIcon name="eye" size={14} /></button>
                    <button type="button" title="Delete group" aria-label="Delete group" onClick={() => onRequestDeleteGroup(group)} className={`${ICON_BUTTON_CLASS} text-danger hover:border-danger`}><AppIcon name="trash" size={14} /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedGroup && (
        <div className="rounded-3xl border border-border/80 bg-surface p-5 shadow-[0_8px_30px_rgba(15,23,42,0.04)] sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Inline quick editor</p>
              <h3 className="mt-1 text-lg font-extrabold text-text-primary">{selectedGroup.label}</h3>
            </div>
            <SiteToggle checked={selectedGroup.enabled} label="Toggle group visibility" onChange={(v) => onUpdateGroup(selectedGroup.id, { enabled: v })} />
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Group label<input className={INPUT_CLASS} value={selectedGroup.label} onChange={(e) => onUpdateGroup(selectedGroup.id, { label: e.target.value })} /></label>
            <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Destination URL<input className={INPUT_CLASS} value={selectedGroup.href} onChange={(e) => onUpdateGroup(selectedGroup.id, { href: e.target.value })} /></label>
          </div>
          <div className="mt-7 border-t border-border/70 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h4 className="text-sm font-extrabold text-text-primary">Links in this group</h4><p className="mt-1 text-xs text-text-muted">Edit label, URL, ordering, and metadata per link.</p></div>
              <button type="button" onClick={() => onAddLink(selectedGroup.id)} className={ICON_BUTTON_CLASS} title="Add link" aria-label="Add link"><AppIcon name="plus" size={15} /></button>
            </div>
            <div className="mt-4 space-y-3">
              {selectedGroup.links.map((link, linkIdx) => (
                <div key={link.id} className="grid gap-3 rounded-2xl border border-border/70 bg-elevated/20 p-3 md:grid-cols-2 xl:grid-cols-[1fr_1.1fr_1.2fr_120px_auto] md:items-end">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Label<input className={INPUT_CLASS} value={link.label} onChange={(e) => onUpdateLink(selectedGroup.id, link.id, { label: e.target.value })} /></label>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Local URL<input className={INPUT_CLASS} value={link.href} onChange={(e) => onUpdateLink(selectedGroup.id, link.id, { href: e.target.value })} /></label>
                  {section === 'header' && (
                    <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Description<input className={INPUT_CLASS} value={link.description ?? ''} onChange={(e) => onUpdateLink(selectedGroup.id, link.id, { description: e.target.value })} /></label>
                  )}
                  {section === 'header' && (
                    <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                      Icon
                      <select className={INPUT_CLASS} value={link.icon ?? 'globe'} onChange={(e) => onUpdateLink(selectedGroup.id, link.id, { icon: e.target.value as (typeof ICON_NAMES)[number] })}>
                        {ICON_NAMES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                      </select>
                    </label>
                  )}
                  <div className="flex items-center justify-end gap-1.5">
                    <SiteToggle checked={link.enabled} label={`Toggle ${link.label}`} onChange={(v) => onUpdateLink(selectedGroup.id, link.id, { enabled: v })} />
                    <button type="button" disabled={linkIdx === 0} title="Move link up" aria-label="Move link up" onClick={() => onMoveLink(selectedGroup.id, linkIdx, -1)} className={ICON_BUTTON_CLASS}><AppIcon name="chevronLeft" size={13} /></button>
                    <button type="button" disabled={linkIdx === selectedGroup.links.length - 1} title="Move link down" aria-label="Move link down" onClick={() => onMoveLink(selectedGroup.id, linkIdx, 1)} className={ICON_BUTTON_CLASS}><AppIcon name="chevronRight" size={13} /></button>
                    <button type="button" title="Delete link" aria-label="Delete link" onClick={() => onRequestDeleteLink(selectedGroup.id, link)} className={`${ICON_BUTTON_CLASS} text-danger hover:border-danger`}><AppIcon name="trash" size={14} /></button>
                  </div>
                </div>
              ))}
              {selectedGroup.links.length === 0 && <p className="rounded-2xl bg-elevated/50 p-5 text-center text-xs text-text-muted">No links yet. Add the first link to this group.</p>}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
