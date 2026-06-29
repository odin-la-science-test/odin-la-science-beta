import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { sopApi } from './api';
import type {
  CreateStandardProcedureRequest,
  StandardProcedure,
  UpdateStandardProcedureRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// SOP HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<
  StandardProcedure,
  CreateStandardProcedureRequest,
  UpdateStandardProcedureRequest
>(sopApi, 'sop-procedures', {
  optimistic: true,
  events: { created: 'sop:created', updated: 'sop:updated', deleted: 'sop:deleted' },
  deleteErrorKey: 'sop.deleteError',
  moduleId: 'sop',
});

export const sopKeys = crud.keys;
export const useMyProcedures = crud.useList;
export const useProcedureDetail = crud.useDetail;
export const useSearchProcedures = crud.useSearch;
export const useCreateProcedure = crud.useCreate;
export const useUpdateProcedure = crud.useUpdate;
export const useDeleteProcedure = crud.useDelete;
export const useRestoreProcedure = crud.useRestore;
export const useBatchDeleteProcedures = crud.useBatchDelete;
