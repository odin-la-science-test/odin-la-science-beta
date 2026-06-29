import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// SIGNET DIALOG STORE — SPI for signets hooks
//
// The signets module registers its hooks here so that
// shared components (add-to-signet-dialog) can use them without
// importing from features/ directly.
// ═══════════════════════════════════════════════════════════════════════════

export interface SignetProvider {
  useMySignets: () => {
    data?: {
      id: number;
      name: string;
      items: { entityType: string; entityId: number }[];
    }[];
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- decoupled provider: store is agnostic to per-module mutation data + react-query MutateOptions shapes
  useCreateSignet: () => { mutate: (data: any, options?: any) => void; isPending: boolean };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- decoupled provider: store is agnostic to per-module mutation data + react-query MutateOptions shapes
  useAddItem: () => { mutate: (data: any, options?: any) => void; isPending: boolean };
}

interface SignetDialogState {
  provider: SignetProvider | null;
  registerSignetProvider: (provider: SignetProvider) => void;
}

export const useSignetDialogStore = create<SignetDialogState>((set) => ({
  provider: null,
  registerSignetProvider: (provider) => set({ provider }),
}));

/** Shorthand to register the provider (called by signets module) */
export const registerSignetProvider = (provider: SignetProvider) => {
  useSignetDialogStore.getState().registerSignetProvider(provider);
};
