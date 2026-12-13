'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AppIcon, WebIconName } from './AppIcon';

export interface RowActionItem {
  label: string;
  icon?: WebIconName;
  variant?: 'default' | 'danger' | 'success';
  disabled?: boolean;
  hidden?: boolean;
  onClick: () => void;
}

export function RowActionMenu({ actions }: { actions: RowActionItem[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const visibleActions = actions.filter((a) => !a.hidden);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (visibleActions.length === 0) return null;

  return (
    <div ref={rootRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Row actions"
        aria-expanded={open}
        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-canvas/60 text-text-secondary transition hover:border-primary/40 hover:bg-elevated hover:text-primary"
      >
        <AppIcon name="moreVertical" size={15} />
      </button>

      {open && (
        <div
          role="menu"
          className="spatial-glass absolute right-0 z-50 mt-1.5 w-56 origin-top-right rounded-xl p-1.5 shadow-2xl"
        >
          {visibleActions.map((act) => {
            const colorCls =
              act.variant === 'danger'
                ? 'text-danger hover:bg-danger-bg'
                : act.variant === 'success'
                  ? 'text-success hover:bg-success-bg'
                  : 'text-text-primary hover:bg-elevated';

            return (
              <button
                key={act.label}
                type="button"
                role="menuitem"
                disabled={act.disabled}
                onClick={() => {
                  setOpen(false);
                  act.onClick();
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition disabled:opacity-40 ${colorCls}`}
              >
                {act.icon && <AppIcon name={act.icon} size={14} />}
                <span>{act.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
