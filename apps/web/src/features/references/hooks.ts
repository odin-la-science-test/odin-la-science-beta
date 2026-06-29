import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { referencesApi } from './api';
import type { CreateReferenceRequest, Reference, UpdateReferenceRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// REFERENCES HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Reference, CreateReferenceRequest, UpdateReferenceRequest>(
  referencesApi,
  'references',
  {
    optimistic: true,
    events: {
      created: 'references:created',
      updated: 'references:updated',
      deleted: 'references:deleted',
    },
    deleteErrorKey: 'references.deleteError',
    moduleId: 'references',
  },
);

export const referencesKeys = crud.keys;
export const useMyReferences = crud.useList;
export const useReferenceDetail = crud.useDetail;
export const useSearchReferences = crud.useSearch;
export const useCreateReference = crud.useCreate;
export const useUpdateReference = crud.useUpdate;
export const useDeleteReference = crud.useDelete;
export const useRestoreReference = crud.useRestore;
export const useBatchDeleteReferences = crud.useBatchDelete;
