'use client';

import React from 'react';
import type { PublicSiteNavGroup, PublicSiteNavLink } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';

const inputClass = 'mt-1 w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}><span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'translate-x-5' : 'translate-x-0'}`} /></button>;
}

export function NavigationGroupDialog({
  open,
  mode,
  type,
  group,
  onClose,
  onChangeGroup,
  onAddLink,
  onChangeLink,
  onDeleteGroup,
  onDeleteLink,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  type: 'header' | 'footer';
  group?: PublicSiteNavGroup;
  onClose: () => void;
  onChangeGroup: (patch: Partial<PublicSiteNavGroup>) => void;
  onAddLink: () => void;
  onChangeLink: (id: string, patch: Partial<PublicSiteNavLink>) => void;
  onDeleteGroup: () => void;
  onDeleteLink: (link: PublicSiteNavLink) => void;
}) {
  if (!group) return null;
  return (
    <ResponsiveDialog open={open} onClose={onClose} title={mode === 'create' ? `Add ${type} menu group` : `Edit ${group.label}`} subtitle="Configure this group and its public links." size="xl" footer={<><button type="button" onClick={onClose} className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-elevated">Cancel</button><button type="button" onClick={onClose} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover">Done editing</button></>}>
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Group label<input className={inputClass} value={group.label} onChange={(event) => onChangeGroup({ label: event.target.value })} /></label>
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">Destination URL<input className={inputClass} value={group.href} onChange={(event) => onChangeGroup({ href: event.target.value })} /></label>
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-elevated/50 p-4"><div><p className="text-sm font-bold text-text-primary">Group visibility</p><p className="mt-1 text-xs text-text-muted">Inactive groups are removed from the public navigation.</p></div><Toggle checked={group.enabled} label="Toggle group visibility" onChange={(enabled) => onChangeGroup({ enabled })} /></div>
        <div className="border-t border-border/70 pt-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-extrabold text-text-primary">Links in this group</h3><p className="mt-1 text-xs text-text-muted">Add, rename, activate, or remove links without leaving this dialog.</p></div><button type="button" onClick={onAddLink} title="Add link" aria-label="Add link" className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/15 hover:bg-primary-hover"><AppIcon name="plus" size={15} /></button></div><div className="mt-4 space-y-3">{group.links.map((link) => <div key={link.id} className="grid gap-3 rounded-2xl border border-border/70 bg-elevated/20 p-3 md:grid-cols-[1fr_1.3fr_auto] md:items-end"><label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Label<input className={inputClass} value={link.label} onChange={(event) => onChangeLink(link.id, { label: event.target.value })} /></label><label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">Local URL<input className={inputClass} value={link.href} onChange={(event) => onChangeLink(link.id, { href: event.target.value })} /></label><div className="flex items-center justify-end gap-2"><Toggle checked={link.enabled} label={`Toggle ${link.label}`} onChange={(enabled) => onChangeLink(link.id, { enabled })} /><button type="button" title="Delete link" aria-label="Delete link" onClick={() => onDeleteLink(link)} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-danger hover:border-danger hover:bg-danger-bg"><AppIcon name="trash" size={14} /></button></div></div>)}{group.links.length === 0 && <p className="rounded-2xl bg-elevated/50 p-6 text-center text-xs text-text-muted">No links yet. Add the first link to this group.</p>}</div></div>
        <div className="flex justify-end border-t border-border/70 pt-4"><button type="button" onClick={onDeleteGroup} className="inline-flex items-center gap-2 rounded-xl border border-danger/30 px-3 py-2 text-xs font-bold text-danger hover:bg-danger-bg"><AppIcon name="trash" size={14} /> Delete group</button></div>
      </div>
    </ResponsiveDialog>
  );
}
