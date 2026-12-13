'use client';

import { create } from 'zustand';
import { BookingType } from '@tour360/shared-contracts';

interface BookingDraftState {
  destinationId: string | null;
  tourPackageId: string | null;
  tourSessionId: string | null;
  bookingType: BookingType;
  participantCount: number;
  language: string;
  guideId: string | null;
  customActivities: string[];
  setDraft: (patch: Partial<Omit<BookingDraftState, 'setDraft' | 'resetDraft'>>) => void;
  resetDraft: () => void;
}

const INITIAL_DRAFT = {
  destinationId: null,
  tourPackageId: null,
  tourSessionId: null,
  bookingType: 'group' as BookingType,
  participantCount: 1,
  language: 'en',
  guideId: null,
  customActivities: [] as string[],
};

export const useBookingDraftStore = create<BookingDraftState>((set) => ({
  ...INITIAL_DRAFT,
  setDraft: (patch) => set((state) => ({ ...state, ...patch })),
  resetDraft: () => set(INITIAL_DRAFT),
}));
