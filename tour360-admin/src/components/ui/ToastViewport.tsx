'use client';

import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ToastVariant } from '@tour360/shared-contracts';
import { useToastStore } from '@/store/useToastStore';
import { AppIcon } from './AppIcon';

const VARIANT_STYLES: Record<ToastVariant, string> = {
  success: 'border-success/40 bg-success-bg text-success',
  error: 'border-danger/40 bg-danger-bg text-danger',
  warning: 'border-warning/40 bg-warning-bg text-warning',
  info: 'border-info/40 bg-info-bg text-info',
};

const VARIANT_ICONS: Record<ToastVariant, 'checkCircle' | 'xCircle' | 'alertTriangle' | 'info'> = {
  success: 'checkCircle',
  error: 'xCircle',
  warning: 'alertTriangle',
  info: 'info',
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            aria-live={toast.variant === 'error' ? 'assertive' : 'polite'}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border p-3.5 shadow-lg ${VARIANT_STYLES[toast.variant]}`}
          >
            <AppIcon name={VARIANT_ICONS[toast.variant]} size={18} className="mt-0.5 shrink-0" />
            <div className="flex-1 text-sm">
              {toast.title && <p className="font-semibold">{toast.title}</p>}
              <p className="opacity-95">{toast.message}</p>
            </div>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
              className="text-xs opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
