'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppIcon, WebIconName } from './AppIcon';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl';
export type DialogVariant = 'modal' | 'drawer';

const MODAL_SIZE_CLASSES: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-xl',
  lg: 'max-w-3xl',
  xl: 'max-w-5xl',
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
  icon?: WebIconName;
  badge?: React.ReactNode;
  size?: DialogSize;
  variant?: DialogVariant;
  zIndexClass?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function ResponsiveDialog({
  open, onClose, title, subtitle, icon, badge,
  size = 'md', variant = 'modal', zIndexClass = 'z-50', footer, children,
}: ResponsiveDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    const prevFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    window.requestAnimationFrame(() => dialogRef.current?.focus());

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); return; }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) { e.preventDefault(); dialogRef.current.focus(); return; }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current)) {
          e.preventDefault(); last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault(); first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
      if (prevFocus && typeof prevFocus.focus === 'function') prevFocus.focus();
    };
  }, [open, onClose]);

  const isDrawer = variant === 'drawer';

  return (
    <AnimatePresence>
      {open && (
        <div
          onClick={onClose}
          className={`fixed inset-0 ${zIndexClass} flex ${isDrawer ? 'justify-end' : 'items-end justify-center p-0 sm:items-center sm:p-4'} bg-black/60 backdrop-blur-[3px]`}
        >
          <motion.div
            ref={dialogRef}
            role="dialog" aria-modal="true" tabIndex={-1}
            onClick={(e) => e.stopPropagation()}
            initial={isDrawer ? { opacity: 0, x: '100%' } : { opacity: 0, scale: 0.97, y: 12 }}
            animate={isDrawer ? { opacity: 1, x: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isDrawer ? { opacity: 0, x: '100%' } : { opacity: 0, scale: 0.97, y: 12 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className={
              isDrawer
                ? `flex h-full w-full flex-col overflow-hidden border-l border-border bg-surface shadow-2xl outline-none ${DRAWER_SIZE_CLASSES[size]}`
                : `spatial-glass flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl shadow-2xl outline-none sm:rounded-3xl ${MODAL_SIZE_CLASSES[size]}`
            }
          >
            <div className="flex items-start justify-between gap-4 border-b border-border bg-elevated/45 px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                {icon && (
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                    <AppIcon name={icon} size={17} />
                  </span>
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate text-base font-bold text-text-primary">{title}</h2>
                    {badge}
                  </div>
                  {subtitle && <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p>}
                </div>
              </div>
              <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-xl p-1.5 text-text-muted transition hover:bg-elevated hover:text-text-primary">
                <AppIcon name="x" size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>

            {footer && (
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-elevated/40 px-5 py-3.5 sm:px-6">
                <span className="hidden text-[11px] text-text-muted sm:inline">Press <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-mono text-[10px]">Esc</kbd> to close</span>
                <div className="ml-auto flex flex-wrap items-center gap-2.5">{footer}</div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
