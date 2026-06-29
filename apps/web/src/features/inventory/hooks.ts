import { createCrudHooks } from '@/hooks/create-crud-hooks';

import { inventoryApi } from './api';
import type {
  CreateInventoryItemRequest,
  InventoryItem,
  UpdateInventoryItemRequest,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY HOOKS - Generated via createCrudHooks factory
// ═══════════════════════════════════════════════════════════════════════════

const crud = createCrudHooks<InventoryItem, CreateInventoryItemRequest, UpdateInventoryItemRequest>(
  inventoryApi,
  'inventory-items',
  {
    optimistic: true,
    events: {
      created: 'inventory:created',
      updated: 'inventory:updated',
      deleted: 'inventory:deleted',
    },
    deleteErrorKey: 'inventory.deleteError',
    moduleId: 'inventory',
  },
);

export const inventoryKeys = crud.keys;
export const useMyItems = crud.useList;
export const useItemDetail = crud.useDetail;
export const useSearchItems = crud.useSearch;
export const useCreateItem = crud.useCreate;
export const useUpdateItem = crud.useUpdate;
export const useDeleteItem = crud.useDelete;
export const useRestoreItem = crud.useRestore;
export const useBatchDeleteItems = crud.useBatchDelete;
