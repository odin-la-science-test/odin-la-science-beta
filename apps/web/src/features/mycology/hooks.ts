import { createCrudHooks } from '@/hooks/create-crud-hooks';
import { createModuleHooks } from '@/hooks/create-module-hooks';

import { mycologyApi, mycologyIdentifyApi } from './api';
import type {
  CreateFungusRequest,
  Fungus,
  FungusProfile,
  FungusSearchParams,
  UpdateFungusRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// MYCOLOGY HOOKS - React Query wrappers
//
// CRUD hooks (list/detail/search + create/update/delete/batch) come from the
// generic createCrudHooks factory. The science identification hooks
// (identifyByProfile / identifyByApiCode) are not part of the CRUD factory, so
// they keep their own createModuleHooks instance over the identify api.
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Fungus, CreateFungusRequest, UpdateFungusRequest>(
  mycologyApi,
  'fungi',
  {
    optimistic: true,
    moduleId: 'mycology',
    deleteErrorKey: 'mycology.deleteError',
    events: {
      created: 'fungi:created',
      updated: 'fungi:updated',
      deleted: 'fungi:deleted',
    },
  },
);

const identify = createModuleHooks<Fungus, FungusSearchParams, FungusProfile>(
  mycologyIdentifyApi,
  'fungi',
);

// Export query keys
export const mycologyKeys = crud.keys;

// List / detail / search
export const useFungi = crud.useList;
export const useFungus = crud.useDetail;
export const useFungiSearch = crud.useSearch;

// CRUD mutations
export const useCreateFungus = crud.useCreate;
export const useUpdateFungus = crud.useUpdate;
export const useDeleteFungus = crud.useDelete;
export const useBatchDeletefungi = crud.useBatchDelete;

// Science identification (unchanged behaviour)
export const useIdentifyByProfile = identify.useIdentifyByProfile;
export const useIdentifyByApiCode = identify.useIdentifyByApiCode;
