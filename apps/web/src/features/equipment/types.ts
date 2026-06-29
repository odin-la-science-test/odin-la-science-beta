// ═══════════════════════════════════════════════════════════════════════════
// EQUIPMENT TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Equipment`/`CreateEquipmentRequest`/`UpdateEquipmentRequest` are aliases over
// the orval-generated DTOs, so a backend contract change surfaces as a TS error
// here and in every consumer (the AgDR-0080 fitness function). The previous
// hand-written interface carried dead `locationName`/`locationFullName` fields
// the backend never returns (the DTO exposes `fullPath`/`fullPathNames` computed
// from `locationId`, plus `collectionId`) — remapped in the consumers.
// ═══════════════════════════════════════════════════════════════════════════

import type { EquipmentStatus } from '@/api/generated/enums';

export type { EquipmentStatus } from '@/api/generated/enums';
export type {
  CreateEquipmentDto as CreateEquipmentRequest,
  EquipmentDto as Equipment,
  UpdateEquipmentDto as UpdateEquipmentRequest,
} from '@/api/generated/schemas';

// Single source of truth for the equipment status → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const EQUIPMENT_STATUS_BADGE_VARIANT: Record<
  EquipmentStatus,
  'success' | 'warning' | 'destructive'
> = {
  OPERATIONAL: 'success',
  MAINTENANCE: 'warning',
  OUT_OF_SERVICE: 'destructive',
};

// Single source of truth for the maintenance-overdue predicate.
// Consumed by both the table config and the detail panel — do not re-inline.
export function isMaintenanceOverdue(dateStr: string | null | undefined): boolean {
  if (!dateStr) return false;
  return new Date(dateStr) < new Date();
}

export function getEquipmentStatusLabelKey(status: EquipmentStatus): string {
  switch (status) {
    case 'OPERATIONAL':
      return 'equipment.status.OPERATIONAL';
    case 'MAINTENANCE':
      return 'equipment.status.MAINTENANCE';
    case 'OUT_OF_SERVICE':
      return 'equipment.status.OUT_OF_SERVICE';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
