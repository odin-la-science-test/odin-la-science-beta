import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { virologyApi } from './api';
import type { CreateViralStrainRequest, UpdateViralStrainRequest, ViralStrain } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// VIROLOGY HOOKS — React Query wrappers (CRUD catalog)
//
// Org-contributed catalog (#629): the read hooks (list / detail / search) plus
// the mutation hooks (create / update / delete / batchDelete) are surfaced via
// createCrudHooks. The active-collection !system gate that authorises mutations
// is enforced generically elsewhere — these hooks only wire the optimistic
// React Query layer. No identify hooks (viruses are not API-coded).
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<ViralStrain, CreateViralStrainRequest, UpdateViralStrainRequest>(
  virologyApi,
  'viralStrains',
  {
    optimistic: true,
    moduleId: 'virology',
    deleteErrorKey: 'virology.deleteError',
    events: {
      created: 'viralStrains:created',
      updated: 'viralStrains:updated',
      deleted: 'viralStrains:deleted',
    },
  },
);

export const virologyKeys = crud.keys;
export const useViralStrains = crud.useList;
export const useViralStrain = crud.useDetail;
export const useViralStrainsSearch = crud.useSearch;
export const useCreateViralStrain = crud.useCreate;
export const useUpdateViralStrain = crud.useUpdate;
export const useDeleteViralStrain = crud.useDelete;
export const useBatchDeleteviralStrains = crud.useBatchDelete;
