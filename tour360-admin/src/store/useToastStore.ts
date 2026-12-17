'use client';

import { create } from 'zustand';
import { ToastVariant } from '@tour360/shared-contracts';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  title?: string;
}

interface ToastState {
  toasts: ToastItem[];
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const toastTimers = new Map<string, ReturnType<typeof setTimeout>>();

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  pushToast: (toast) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    set((state) => {
      const next = [...state.toasts, { ...toast, id }];
      const overflow = next.length > 5 ? next.slice(0, next.length - 5) : [];
      for (const old of overflow) {
        const timer = toastTimers.get(old.id);
        if (timer) { clearTimeout(timer); toastTimers.delete(old.id); }
      }
      return { toasts: next.slice(-5) };
    });
    const timer = setTimeout(() => {
      toastTimers.delete(id);
      set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
    }, 4500);
    toastTimers.set(id, timer);
  },
  dismissToast: (id) => {
    const timer = toastTimers.get(id);
    if (timer) { clearTimeout(timer); toastTimers.delete(id); }
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },
}));
