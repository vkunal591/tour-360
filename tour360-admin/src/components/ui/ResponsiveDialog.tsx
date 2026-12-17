'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AdminIconName, AppIcon } from './AppIcon';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';
export type DialogVariant = 'modal' | 'drawer';

const MODAL_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-2xl',
  lg: 'sm:max-w-4xl',
  xl: 'sm:max-w-5xl',
};

const DRAWER_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-xl',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-3xl',
};

interface ResponsiveDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: AdminIconName;
  badge?: React.ReactNode;
  size?: DialogSize;
  variant?: DialogVariant;
  closeDisabled?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function ResponsiveDialog({
  open,
  onClose,
  title,
  subtitle,
  icon,
  badge,
  size = 'md',
  variant = 'modal',
  closeDisabled = false,
  footer,
  children,
}: ResponsiveDialogProps) {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !closeDisabled) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose, closeDisabled]);

  const isDrawer = variant === 'drawer';

  return (
    <AnimatePresence>
      {open && (
        <div
          className={`fixed inset-0 z-50 flex ${isDrawer ? 'justify-end' : 'items-end justify-center p-0 sm:items-center sm:p-4'}`}
          role="dialog"
          aria-modal="true"
          aria-label={title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => { if (!closeDisabled) onClose(); }}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[3px]"
          />

          <motion.div
            initial={isDrawer ? { opacity: 0, x: '100%' } : { opacity: 0, scale: 0.97, y: 12 }}
            animate={isDrawer ? { opacity: 1, x: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isDrawer ? { opacity: 0, x: '100%' } : { opacity: 0, scale: 0.97, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={
              isDrawer
                ? `relative z-10 flex h-full w-full flex-col overflow-hidden border-l border-border bg-surface shadow-dialog ${DRAWER_SIZE_CLASSES[size]}`
                : `relative z-10 flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl border border-border-strong bg-surface shadow-dialog sm:max-h-[90vh] sm:rounded-3xl ${MODAL_SIZE_CLASSES[size]}`
            }
          >
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-subtle/70 px-5 py-4 sm:px-7 sm:py-5">
              <div className="flex min-w-0 items-start gap-3">
                {icon && (
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                    <AppIcon name={icon} size={17} />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-extrabold tracking-tight text-text-primary sm:text-lg">
                      {title}
                    </h2>
                    {badge}
                  </div>
                  {subtitle && (
                    <p className="mt-0.5 text-xs leading-relaxed text-text-muted">{subtitle}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={closeDisabled}
                onClick={onClose}
                aria-label="Close dialog"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-transparent text-text-muted transition hover:border-border hover:bg-elevated hover:text-text-primary disabled:opacity-40"
              >
                <AppIcon name="x" size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>

            {footer && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-subtle/80 px-5 py-3.5 sm:px-7">
                <span className="hidden text-[11px] font-medium text-text-muted sm:inline">
                  Press <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> to close
                </span>
                <div className="ml-auto flex flex-wrap items-center gap-2.5">{footer}</div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
