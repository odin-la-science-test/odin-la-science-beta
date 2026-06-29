// ═══════════════════════════════════════════════════════════════════════════
// STORAGE TYPES - Domain types for storage locations module
// ═══════════════════════════════════════════════════════════════════════════

const STORAGE_TYPE_KEYS: Record<string, string> = {
  BOX: 'storage.types.BOX',
  DRAWER: 'storage.types.DRAWER',
  FREEZER: 'storage.types.FREEZER',
  FRIDGE: 'storage.types.FRIDGE',
  ROOM: 'storage.types.ROOM',
  SHELF: 'storage.types.SHELF',
};

export function getStorageTypeLabelKey(type: string): string {
  return STORAGE_TYPE_KEYS[type] ?? type;
}

// Single source of truth for the storage type → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const STORAGE_TYPE_BADGE_VARIANT: Record<string, 'outline' | 'secondary' | 'destructive'> = {
  ROOM: 'outline',
  FREEZER: 'destructive',
  FRIDGE: 'secondary',
  SHELF: 'outline',
  DRAWER: 'outline',
  BOX: 'outline',
};

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreateStorageLocationDto as CreateStorageLocationRequest,
  StorageLocationDto as StorageLocation,
  UpdateStorageLocationDto as UpdateStorageLocationRequest,
} from '@/api/generated/schemas';
