import { create } from 'zustand';
import { ToastVariant } from '@tour360/shared-contracts';

export interface MobileToast {
  id: string;
  variant: ToastVariant;
  message: string;
}

interface ToastState {
  current: MobileToast | null;
  showToast: (variant: ToastVariant, message: string) => void;
  hideToast: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  current: null,
  showToast: (variant, message) => {
    const id = String(Date.now());
    set({ current: { id, variant, message } });
    setTimeout(() => {
      set((s) => (s.current?.id === id ? { current: null } : s));
    }, 3500);
  },
  hideToast: () => set({ current: null }),
}));
