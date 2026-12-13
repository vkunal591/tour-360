'use client';

import React, { useEffect } from 'react';
import { AppIcon } from './AppIcon';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-2xl',
  lg: 'sm:max-w-4xl',
  xl: 'sm:max-w-5xl',
};

interface ResponsiveDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: DialogSize;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function ResponsiveDialog({
  open,
  onClose,
  title,
  subtitle,
  size = 'md',
  footer,
  children,
}: ResponsiveDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Responsive Container */}
      <div
        className={`relative z-10 flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-border/80 bg-surface shadow-[0_24px_80px_rgba(15,23,42,0.24)] sm:max-h-[90vh] sm:rounded-3xl ${SIZE_CLASSES[size]}`}
      >
        {/* Sticky Header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border/80 bg-surface px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-extrabold tracking-tight text-text-primary sm:text-xl">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 rounded-lg p-1.5 text-text-muted transition hover:bg-elevated hover:text-text-primary"
          >
            <AppIcon name="x" size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>

        {/* Optional Sticky Footer */}
        {footer && (
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-border/80 bg-elevated/30 px-5 py-4 sm:px-7">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
