import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATION PROVIDER STORE — SPI for annotations hooks
//
// The annotations module registers its hooks here so that
// shared components (annotation-panel) can use them without
// importing from features/ directly.
// ═══════════════════════════════════════════════════════════════════════════

export interface AnnotationProviderHooks {
  useEntityAnnotations: (
    entityType: string,
    entityId: number,
  ) => {
    data?: { id: number; content: string; color: string; createdAt: string }[];
    isLoading: boolean;
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- decoupled provider: store is agnostic to per-module mutation data + react-query MutateOptions shapes
  useCreateAnnotation: () => { mutate: (data: any, options?: any) => void; isPending: boolean };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- decoupled provider: react-query MutateOptions shape is opaque to the store
  useDeleteAnnotation: () => { mutate: (id: number, options?: any) => void; isPending: boolean };
  annotationsKeys: { entity: (entityType: string, entityId: number) => readonly unknown[] };
}

interface AnnotationProviderState {
  provider: AnnotationProviderHooks | null;
  registerAnnotationProvider: (provider: AnnotationProviderHooks) => void;
}

export const useAnnotationProviderStore = create<AnnotationProviderState>((set) => ({
  provider: null,
  registerAnnotationProvider: (provider) => set({ provider }),
}));

/** Shorthand to register the provider (called by annotations module) */
export const registerAnnotationProvider = (provider: AnnotationProviderHooks) => {
  useAnnotationProviderStore.getState().registerAnnotationProvider(provider);
};
