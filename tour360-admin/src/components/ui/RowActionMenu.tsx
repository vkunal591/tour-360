'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AdminIconName, AppIcon } from './AppIcon';

export interface RowActionItem {
  label: string;
  icon?: AdminIconName;
  variant?: 'default' | 'success' | 'danger';
  hidden?: boolean;
  onClick: () => void;
}

export function RowActionMenu({ actions }: { actions: RowActionItem[] }) {
  const visibleActions = actions.filter((a) => !a.hidden);
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(e.target as Node) &&
        btnRef.current &&
        !btnRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleClose = () => setOpen(false);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('scroll', handleClose, true);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('scroll', handleClose, true);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  if (visibleActions.length === 0) return null;

  const directActions = visibleActions.slice(0, 4);
  const overflowActions = visibleActions.slice(4);

  const actionColor = (variant?: RowActionItem['variant']) =>
    variant === 'danger'
      ? 'text-danger hover:border-danger hover:bg-danger-bg'
      : variant === 'success'
        ? 'text-success hover:border-success hover:bg-success-bg'
        : 'text-text-secondary hover:border-primary hover:bg-elevated hover:text-primary';

  const toggleMenu = () => {
    if (!open && btnRef.current) {
      const rect = btnRef.current.getBoundingClientRect();
      const menuWidth = 192;
      const estimatedHeight = overflowActions.length * 36 + 16;
      const openUpward = rect.bottom + estimatedHeight > window.innerHeight - 16;
      setCoords({
        top: openUpward ? Math.max(8, rect.top - estimatedHeight - 4) : rect.bottom + 4,
        left: Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8)),
      });
    }
    setOpen((v) => !v);
  };

  return (
    <div className="flex items-center justify-end gap-1 text-right">
      {directActions.map((act) => (
        <button
          key={act.label}
          type="button"
          onClick={act.onClick}
          title={act.label}
          aria-label={act.label}
          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent transition ${actionColor(act.variant)}`}
        >
          {act.icon && <AppIcon name={act.icon} size={14} />}
        </button>
      ))}

      {overflowActions.length > 0 && <button
        ref={btnRef}
        type="button"
        onClick={toggleMenu}
        aria-label="More row actions"
        className="rounded-lg p-1.5 text-text-muted transition hover:bg-elevated hover:text-text-primary"
      >
        <AppIcon name="moreVertical" size={16} />
      </button>}

      {open && overflowActions.length > 0 && (
        <div
          ref={menuRef}
          style={{ top: coords.top, left: coords.left }}
          className="fixed z-50 w-48 rounded-xl border border-border bg-surface p-1.5 text-left shadow-xl"
        >
          {overflowActions.map((act) => {
            const colorCls =
              act.variant === 'danger'
                ? 'text-danger hover:bg-danger-bg'
                : act.variant === 'success'
                  ? 'text-success hover:bg-success-bg'
                  : 'text-text-secondary hover:bg-elevated hover:text-text-primary';
            return (
              <button
                key={act.label}
                type="button"
                onClick={() => {
                  setOpen(false);
                  act.onClick();
                }}
                className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition ${colorCls}`}
              >
                {act.icon && <AppIcon name={act.icon} size={14} className="shrink-0" />}
                <span className="truncate">{act.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
