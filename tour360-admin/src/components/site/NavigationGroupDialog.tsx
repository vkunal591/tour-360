'use client';

import React, { useEffect, useState } from 'react';
import { ICON_NAMES, type PublicSiteNavGroup, type PublicSiteNavLink } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { ResponsiveDialog } from '@/components/ui/ResponsiveDialog';
import { createBlankLink, moveArrayItem } from '@/features/site-settings/siteSettings.helper';

const inputClass =
  'mt-1 w-full rounded-xl border border-border bg-canvas px-3 py-2 text-sm text-text-primary outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10';

const isLocalPath = (href: string) =>
  href.trim().startsWith('/') && !href.trim().startsWith('//') && !href.includes('\\');

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full p-1 transition ${checked ? 'bg-primary' : 'bg-slate-300 dark:bg-slate-600'}`}>
      <span className={`block h-4 w-4 rounded-full bg-white shadow-sm transition ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

export function NavigationGroupDialog({
  open, mode, type, group, onClose, onSave, onDeleteGroup,
}: {
  open: boolean;
  mode: 'create' | 'edit';
  type: 'header' | 'footer';
  group: PublicSiteNavGroup | null;
  onClose: () => void;
  onSave: (next: PublicSiteNavGroup) => void;
  onDeleteGroup?: () => void;
}) {
  const [draft, setDraft] = useState<PublicSiteNavGroup | null>(group);

  useEffect(() => {
    if (open && group) setDraft({ ...group, links: group.links.map((l) => ({ ...l })) });
    else if (!open) setDraft(null);
  }, [open, group]);

  if (!draft) return null;

  const updateLink = (id: string, patch: Partial<PublicSiteNavLink>) =>
    setDraft((cur) => cur ? { ...cur, links: cur.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) } : cur);

  const invalidGroup = !draft.label.trim() || !isLocalPath(draft.href);
  const invalidLink = draft.links.some((l) => !l.label.trim() || !isLocalPath(l.href));

  return (
    <ResponsiveDialog
      open={open}
      onClose={onClose}
      title={mode === 'create' ? `Add ${type} menu group` : `Edit ${draft.label || 'menu group'}`}
      subtitle="Draft changes apply locally when saved; click Cancel to discard."
      size="xl"
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-xl border border-border bg-surface px-4 py-2.5 text-xs font-bold text-text-secondary hover:bg-elevated">Cancel</button>
          <button type="button" disabled={invalidGroup || invalidLink} onClick={() => onSave(draft)} className="rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-white hover:bg-primary-hover disabled:opacity-50">
            {mode === 'create' ? 'Add Group' : 'Apply Changes'}
          </button>
        </>
      }
    >
      <div className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
            Group label *
            <input className={inputClass} value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          </label>
          <label className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
            Destination URL *
            <input className={inputClass} placeholder="/destinations" value={draft.href} onChange={(e) => setDraft({ ...draft, href: e.target.value })} />
            {!isLocalPath(draft.href) && <span className="mt-1 block text-[11px] font-normal normal-case text-danger">Must be a local path starting with /</span>}
          </label>
        </div>

        <div className="flex items-center justify-between rounded-2xl bg-elevated/50 p-4">
          <div>
            <p className="text-sm font-bold text-text-primary">Group visibility</p>
            <p className="mt-1 text-xs text-text-muted">Inactive groups are removed from public navigation.</p>
          </div>
          <Toggle checked={draft.enabled} label="Toggle group visibility" onChange={(enabled) => setDraft({ ...draft, enabled })} />
        </div>

        <div className="border-t border-border/70 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-text-primary">Links in this group</h3>
              <p className="mt-1 text-xs text-text-muted">Add, reorder, describe, or toggle links cleanly.</p>
            </div>
            <button type="button" onClick={() => setDraft({ ...draft, links: [...draft.links, createBlankLink(type === 'header')] })} title="Add link" aria-label="Add link" className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-md shadow-primary/15 hover:bg-primary-hover">
              <AppIcon name="plus" size={15} />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {draft.links.map((link, idx) => (
              <div key={link.id} className="grid gap-3 rounded-2xl border border-border/70 bg-elevated/20 p-3 md:grid-cols-2 xl:grid-cols-[1fr_1.1fr_1.2fr_120px_auto] md:items-end">
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Label *<input className={inputClass} value={link.label} onChange={(e) => updateLink(link.id, { label: e.target.value })} />
                </label>
                <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                  Local URL *<input className={inputClass} value={link.href} onChange={(e) => updateLink(link.id, { href: e.target.value })} />
                </label>
                {type === 'header' && (
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    Description<input className={inputClass} value={link.description ?? ''} onChange={(e) => updateLink(link.id, { description: e.target.value })} />
                  </label>
                )}
                {type === 'header' && (
                  <label className="text-[10px] font-bold uppercase tracking-wider text-text-muted">
                    Icon
                    <select className={inputClass} value={link.icon ?? 'globe'} onChange={(e) => updateLink(link.id, { icon: e.target.value as (typeof ICON_NAMES)[number] })}>
                      {ICON_NAMES.map((icon) => <option key={icon} value={icon}>{icon}</option>)}
                    </select>
                  </label>
                )}
                <div className="flex items-center justify-end gap-1.5">
                  <Toggle checked={link.enabled} label={`Toggle ${link.label}`} onChange={(enabled) => updateLink(link.id, { enabled })} />
                  <button type="button" disabled={idx === 0} onClick={() => setDraft({ ...draft, links: moveArrayItem(draft.links, idx, -1) })} title="Move link up" aria-label="Move link up" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:border-primary disabled:opacity-40"><AppIcon name="chevronLeft" size={13} /></button>
                  <button type="button" disabled={idx === draft.links.length - 1} onClick={() => setDraft({ ...draft, links: moveArrayItem(draft.links, idx, 1) })} title="Move link down" aria-label="Move link down" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary hover:border-primary disabled:opacity-40"><AppIcon name="chevronRight" size={13} /></button>
                  <button type="button" title="Delete link" aria-label="Delete link" onClick={() => setDraft({ ...draft, links: draft.links.filter((l) => l.id !== link.id) })} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border text-danger hover:border-danger hover:bg-danger-bg"><AppIcon name="trash" size={14} /></button>
                </div>
              </div>
            ))}
            {draft.links.length === 0 && <p className="rounded-2xl bg-elevated/50 p-6 text-center text-xs text-text-muted">No links yet. Add the first link to this group.</p>}
          </div>
        </div>

        {mode === 'edit' && onDeleteGroup && (
          <div className="flex justify-end border-t border-border/70 pt-4">
            <button type="button" onClick={onDeleteGroup} className="inline-flex items-center gap-2 rounded-xl border border-danger/30 px-3 py-2 text-xs font-bold text-danger hover:bg-danger-bg">
              <AppIcon name="trash" size={14} /> Delete group
            </button>
          </div>
        )}
      </div>
    </ResponsiveDialog>
  );
}
