import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { equipmentApi } from './api';
import type { CreateEquipmentRequest, Equipment, UpdateEquipmentRequest } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<Equipment, CreateEquipmentRequest, UpdateEquipmentRequest>(
  equipmentApi,
  'equipment',
  {
    optimistic: true,
    events: {
      created: 'equipment:created',
      updated: 'equipment:updated',
      deleted: 'equipment:deleted',
    },
    deleteErrorKey: 'equipment.deleteError',
    moduleId: 'equipment',
  },
);

export const equipmentKeys = crud.keys;
export const useMyEquipment = crud.useList;
export const useEquipmentDetail = crud.useDetail;
export const useSearchEquipment = crud.useSearch;
export const useCreateEquipment = crud.useCreate;
export const useUpdateEquipment = crud.useUpdate;
export const useDeleteEquipment = crud.useDelete;
export const useRestoreEquipment = crud.useRestore;
export const useBatchDeleteEquipment = crud.useBatchDelete;
