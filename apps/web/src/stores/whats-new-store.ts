import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { APP_VERSION } from '@/lib/app-version';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

interface WhatsNewState {
  lastSeenVersion: string | null;
  isOpen: boolean;
  open: () => void;
  close: () => void;
  shouldShow: () => boolean;
}

export const useWhatsNewStore = create<WhatsNewState>()(
  persist(
    (set, get) => ({
      lastSeenVersion: null,
      isOpen: false,

      open: () => set({ isOpen: true }),

      close: () => set({ isOpen: false, lastSeenVersion: APP_VERSION }),

      shouldShow: () => {
        const { lastSeenVersion } = get();
        return lastSeenVersion !== APP_VERSION;
      },
    }),
    {
      name: LOCAL_STORAGE_KEYS.whatsNew,
      version: 0,
      merge: validatedMerge<WhatsNewState>(),
      // AgDR-0050: only `lastSeenVersion` is a genuine preference. `isOpen` is the
      // transient modal-open flag — never persist it (a reload must not reopen the
      // modal).
      partialize: (state) => ({ lastSeenVersion: state.lastSeenVersion }),
    },
  ),
);
