import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import type { ViewMode } from '@/components/modules/types';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

interface ViewState {
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  toggleViewMode: () => void;
}

export const useViewStore = create<ViewState>()(
  persist(
    (set) => ({
      viewMode: 'table',

      setViewMode: (mode) => set({ viewMode: mode }),

      toggleViewMode: () =>
        set((state) => ({
          viewMode: state.viewMode === 'table' ? 'cards' : 'table',
        })),
    }),
    {
      name: LOCAL_STORAGE_KEYS.view,
      version: 0,
      merge: validatedMerge<ViewState>(),
    },
  ),
);
