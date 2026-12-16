'use client';

import React from 'react';
import { AppIcon } from '@/components/ui/AppIcon';

export interface CustomerNotif {
  id: string;
  title: string;
  body: string;
  readAtUtc: string | null;
  createdAtUtc: string;
}

export function SiteHeaderNotifications({
  notifications,
  unreadCount,
  open,
  onToggle,
  onMarkRead,
}: {
  notifications: CustomerNotif[];
  unreadCount: number;
  open: boolean;
  onToggle: () => void;
  onMarkRead: (id: string) => void;
}) {
  return (
    <div className="relative">
      <button
        type="button"
        onClick={onToggle}
        aria-label="Notifications"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface text-text-secondary transition hover:border-primary/40 hover:text-primary"
      >
        <AppIcon name="bell" size={14} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-on-primary">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-border bg-surface p-3.5 text-text-primary shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-text-primary">Notifications</span>
            <span className="text-[11px] text-text-muted">{unreadCount} unread</span>
          </div>
          {notifications.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">All caught up on your tours &amp; orders.</p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => { if (!n.readAtUtc) onMarkRead(n.id); }}
                  className={`w-full rounded-xl border p-2.5 text-left text-xs transition ${
                    n.readAtUtc ? 'border-border bg-elevated/40 text-text-muted' : 'border-primary/30 bg-primary-soft text-text-primary'
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="mt-0.5 text-[11px] opacity-90">{n.body}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
