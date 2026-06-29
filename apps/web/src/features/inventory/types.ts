// ═══════════════════════════════════════════════════════════════════════════
// INVENTORY TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `InventoryItem`/`Create…`/`Update…` alias the orval-generated DTOs, so a
// backend contract change surfaces as a TS error here and in every consumer
// (the AgDR-0080 fitness function). The previous hand-written interface carried
// dead `storageLocationName`/`storageLocationFullName` fields the backend never
// returns; the DTO exposes `fullPath` (location names, computed from
// `storageLocationId`) + `collectionId` + `lowStock` — remapped in the consumers.
// `type`/`unit` are free-form strings backend-side (no enum); the label helpers
// keep their i18n key maps.
// ═══════════════════════════════════════════════════════════════════════════

export type {
  CreateInventoryItemDto as CreateInventoryItemRequest,
  InventoryItemDto as InventoryItem,
  UpdateInventoryItemDto as UpdateInventoryItemRequest,
} from '@/api/generated/schemas';

const INVENTORY_TYPE_KEYS: Record<string, string> = {
  CONSUMABLE: 'inventory.types.CONSUMABLE',
  OTHER: 'inventory.types.OTHER',
  REAGENT: 'inventory.types.REAGENT',
  SOLUTION: 'inventory.types.SOLUTION',
};

const INVENTORY_UNIT_KEYS: Record<string, string> = {
  G: 'inventory.units.G',
  KG: 'inventory.units.KG',
  L: 'inventory.units.L',
  ML: 'inventory.units.ML',
  PACK: 'inventory.units.PACK',
  UNIT: 'inventory.units.UNIT',
};

// Single source of truth for the inventory type → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const INVENTORY_TYPE_BADGE_VARIANT: Record<string, 'outline' | 'secondary' | 'default'> = {
  REAGENT: 'outline',
  CONSUMABLE: 'secondary',
  SOLUTION: 'default',
  OTHER: 'outline',
};

/** Whether an expiration date is in the past. One home for the expiry rule. */
export function isExpired(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

export function getInventoryTypeLabelKey(type: string): string {
  return INVENTORY_TYPE_KEYS[type] ?? type;
}

export function getInventoryUnitLabelKey(unit: string): string {
  return INVENTORY_UNIT_KEYS[unit] ?? unit;
}
