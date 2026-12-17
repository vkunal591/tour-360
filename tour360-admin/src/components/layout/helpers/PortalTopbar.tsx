'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { PERMISSIONS } from '@tour360/shared-contracts';
import { AppIcon } from '@/components/ui/AppIcon';
import { CurrencySwitcher } from '@/components/ui/CurrencySwitcher';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { ThemeSwitcher } from '@/components/ui/ThemeSwitcher';
import type { NotificationRow } from './portalShell.types';

interface PortalTopbarProps {
  portalKind: 'admin' | 'branch';
  portalLabel: string;
  pageTitle: string;
  displayName: string;
  roleLabel: string;
  initials: string;
  hasAccessToken: boolean;
  canManageSettings: boolean;
  notifications: NotificationRow[];
  onToggleNav: () => void;
  onOpenCommandPalette: () => void;
  onMarkNotificationRead: (id: string) => void;
  onLogout: () => void;
}

export function PortalTopbar({
  portalKind, portalLabel, pageTitle, displayName, roleLabel, initials, hasAccessToken, canManageSettings,
  notifications, onToggleNav, onOpenCommandPalette, onMarkNotificationRead, onLogout,
}: PortalTopbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const menusRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.readAtUtc).length;

  useEffect(() => {
    if (!notifOpen && !profileOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { setNotifOpen(false); setProfileOpen(false); }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [notifOpen, profileOpen]);

  return (
    <header className="sticky top-0 z-30 flex h-[72px] items-center justify-between gap-4 border-b border-border bg-surface/90 px-4 shadow-sm backdrop-blur-xl sm:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" onClick={onToggleNav} aria-label="Toggle navigation" className="rounded-xl border border-transparent p-2 text-text-secondary transition hover:border-border hover:bg-elevated hover:text-text-primary">
          <AppIcon name="menu" size={18} />
        </button>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">{portalLabel}</p>
          <p className="truncate text-sm font-extrabold tracking-tight text-text-primary sm:text-base">{pageTitle}</p>
        </div>
      </div>

      <div ref={menusRef} className="flex items-center gap-2 sm:gap-2.5">
        <button type="button" onClick={onOpenCommandPalette} className="hidden items-center gap-2 rounded-xl border border-border bg-subtle px-3 py-1.5 text-xs text-text-muted transition hover:border-primary/40 hover:text-text-primary md:inline-flex">
          <AppIcon name="search" size={13} />
          <span>Quick jump...</span>
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-secondary">⌘K</kbd>
        </button>

        <ThemeSwitcher />
        <CurrencySwitcher />
        <LanguageSwitcher />

        <div className="relative">
          <button type="button" aria-expanded={notifOpen} aria-label="Notifications" onClick={() => { setNotifOpen((v) => !v); setProfileOpen(false); }} className="relative rounded-xl border border-border bg-surface p-2 text-text-secondary transition hover:border-primary/40 hover:bg-elevated">
            <AppIcon name="bell" size={17} />
            {unreadCount > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-white ring-2 ring-surface">{unreadCount}</span>}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-border bg-surface p-3 shadow-dialog">
              <div className="flex items-center justify-between border-b border-border pb-2">
                <p className="text-xs font-bold text-text-primary">Notifications</p>
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{unreadCount} unread</span>
              </div>
              <div className="mt-2 max-h-72 space-y-2 overflow-y-auto text-xs">
                {notifications.length === 0 ? (
                  <p className="rounded-xl bg-elevated/60 p-4 text-center text-text-muted">No notifications yet.</p>
                ) : (
                  notifications.map((n) => (
                    <button key={n.id} type="button" onClick={() => { if (!n.readAtUtc) onMarkNotificationRead(n.id); }} className={`block w-full rounded-xl p-2.5 text-left transition ${n.readAtUtc ? 'bg-elevated/40 text-text-muted' : 'bg-primary/10 text-text-primary hover:bg-primary/15'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold">{n.title}</p>
                        {n.createdAtUtc && <span className="shrink-0 font-mono text-[10px] text-text-muted">{new Date(n.createdAtUtc).toLocaleDateString()}</span>}
                      </div>
                      <p className="mt-0.5 text-[11px] text-text-secondary">{n.body}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="relative">
          <button type="button" aria-expanded={profileOpen} onClick={() => { setProfileOpen((v) => !v); setNotifOpen(false); }} className="flex items-center gap-2.5 rounded-xl border border-border/70 bg-subtle px-2.5 py-1.5 text-left transition hover:border-primary/40 hover:bg-elevated">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-xs font-extrabold text-white shadow-sm">{initials || 'T3'}</div>
            <div className="hidden sm:block">
              <p className="text-xs font-bold leading-tight text-text-primary">{displayName}</p>
              <p className="text-[11px] leading-tight text-text-muted">{roleLabel}</p>
            </div>
            <AppIcon name="chevronDown" size={14} className="hidden text-text-muted sm:block" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-border bg-surface p-1.5 shadow-dialog">
              {portalKind === 'admin' && canManageSettings && (
                <Link href="/admin/settings" onClick={() => setProfileOpen(false)} data-perm={PERMISSIONS.SETTINGS_MANAGE} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated hover:text-text-primary">
                  <AppIcon name="settings" size={14} /><span>Platform Settings</span>
                </Link>
              )}
              {portalKind === 'branch' && (
                <Link href="/branch-panel/profile" onClick={() => setProfileOpen(false)} className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-text-secondary hover:bg-elevated hover:text-text-primary">
                  <AppIcon name="building" size={14} /><span>Branch Profile</span>
                </Link>
              )}
              <button type="button" onClick={() => { setProfileOpen(false); onLogout(); }} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-danger hover:bg-danger-bg">
                <AppIcon name="logOut" size={14} /><span>{hasAccessToken ? 'Sign Out' : 'Go to Sign In'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
