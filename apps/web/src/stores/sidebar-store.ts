import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { LOCAL_STORAGE_KEYS } from './_localStorage-keys';
import { validatedMerge } from './persist-utils';

interface SidebarState {
  isOpen: boolean;
  toggle: () => void;
  setOpen: (open: boolean) => void;
}

export const useSidebarStore = create<SidebarState>()(
  persist(
    (set) => ({
      isOpen: false,

      toggle: () => set((state) => ({ isOpen: !state.isOpen })),

      setOpen: (open) => set({ isOpen: open }),
    }),
    {
      name: LOCAL_STORAGE_KEYS.sidebar,
      version: 0,
      merge: validatedMerge<SidebarState>(),
    },
  ),
);
