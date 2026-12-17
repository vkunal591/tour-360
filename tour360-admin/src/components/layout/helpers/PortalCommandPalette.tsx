'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { AdminIconName, AppIcon } from '@/components/ui/AppIcon';
import type { SidebarNavItem } from './portalShell.types';

interface CommandEntry {
  id: string;
  label: string;
  group: string;
  href: string;
  icon: AdminIconName;
}

export function PortalCommandPalette({
  open,
  navItems,
  onClose,
}: {
  open: boolean;
  navItems: SidebarNavItem[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!open) { setQuery(''); setActiveIndex(0); }
  }, [open]);

  const entries = useMemo<CommandEntry[]>(() => {
    const list: CommandEntry[] = [];
    for (const item of navItems) {
      if (item.href) list.push({ id: item.id, label: item.label, group: item.sectionLabel ?? 'Navigation', href: item.href, icon: item.icon });
      if (item.children) {
        for (const child of item.children) list.push({ id: `${item.id}-${child.href}-${child.label}`, label: child.label, group: item.label, href: child.href, icon: item.icon });
      }
    }
    return list;
  }, [navItems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries.slice(0, 12);
    return entries.filter((e) => e.label.toLowerCase().includes(q) || e.group.toLowerCase().includes(q));
  }, [entries, query]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  const navigate = (href: string) => { onClose(); router.push(href); };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') { onClose(); return; }
    if (e.key === 'ArrowDown' && filtered.length) {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % filtered.length);
    } else if (e.key === 'ArrowUp' && filtered.length) {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      navigate(filtered[activeIndex].href);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Quick navigation">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px]" />
          <motion.div initial={{ opacity: 0, scale: 0.97, y: -8 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97, y: -8 }} transition={{ duration: 0.15 }} className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border-strong bg-surface shadow-dialog">
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <AppIcon name="search" size={16} className="text-primary" />
              <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onKeyDown} placeholder="Jump to any page, module, or queue..." className="w-full bg-transparent text-sm text-text-primary outline-none placeholder:text-text-muted" />
              <kbd className="rounded-md border border-border bg-elevated px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-muted">ESC</kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-8 text-center text-xs text-text-muted">No matching routes found.</p>
              ) : (
                filtered.map((entry, idx) => (
                  <button
                    key={entry.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => navigate(entry.href)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${idx === activeIndex ? 'bg-primary/15' : 'hover:bg-primary/10'}`}
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-elevated text-primary"><AppIcon name={entry.icon} size={15} /></span>
                      <span>
                        <span className="block text-xs font-bold text-text-primary">{entry.label}</span>
                        <span className="block text-[10px] font-medium text-text-muted">{entry.group}</span>
                      </span>
                    </span>
                    <span className="font-mono text-[10px] text-text-muted">{entry.href}</span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
