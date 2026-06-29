// ═══════════════════════════════════════════════════════════════════════════
// SOP TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
// ═══════════════════════════════════════════════════════════════════════════

import type { StandardProcedureDto } from '@/api/generated/schemas';

export type {
  CreateStandardProcedureDto as CreateStandardProcedureRequest,
  StandardProcedureDto as StandardProcedure,
  UpdateStandardProcedureDto as UpdateStandardProcedureRequest,
} from '@/api/generated/schemas';

/** Procedure status — Prisma enum, drives filtering logic. Derived from the contract. */
export type SopStatus = StandardProcedureDto['status'];

// Single source of truth for the SOP status → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const SOP_STATUS_BADGE_VARIANT: Record<SopStatus, 'secondary' | 'success' | 'outline'> = {
  DRAFT: 'secondary',
  ACTIVE: 'success',
  ARCHIVED: 'outline',
};

export function getSopStatusLabelKey(status: SopStatus): string {
  switch (status) {
    case 'DRAFT':
      return 'sop.status.DRAFT';
    case 'ACTIVE':
      return 'sop.status.ACTIVE';
    case 'ARCHIVED':
      return 'sop.status.ARCHIVED';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
