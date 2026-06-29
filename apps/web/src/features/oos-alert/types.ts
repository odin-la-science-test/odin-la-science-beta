// ═══════════════════════════════════════════════════════════════════════════
// OOS ALERT TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `OutOfSpecAlert`/`Create…`/`Update…` alias the orval-generated DTOs, so a
// backend contract change surfaces as a TS error here and in every consumer
// (the AgDR-0080 fitness function). NB: the update DTO does NOT carry
// `status`/`resolvedBy` — status transitions go through investigate/resolve.
// ═══════════════════════════════════════════════════════════════════════════

import type { OosStatus } from '@/api/generated/enums';

export type { OosStatus } from '@/api/generated/enums';
export type {
  CreateOosAlertDto as CreateOutOfSpecAlertRequest,
  OosAlertDto as OutOfSpecAlert,
  UpdateOosAlertDto as UpdateOutOfSpecAlertRequest,
} from '@/api/generated/schemas';

// Single source of truth for the OOS status → badge colour policy.
// Consumed by both the table config and the alert detail panel — do not re-declare.
export const OOS_STATUS_BADGE_VARIANT: Record<OosStatus, 'destructive' | 'warning' | 'success'> = {
  OPEN: 'destructive',
  INVESTIGATED: 'warning',
  RESOLVED: 'success',
};

export function getOosStatusLabelKey(status: OosStatus): string {
  switch (status) {
    case 'OPEN':
      return 'oosAlert.status.OPEN';
    case 'INVESTIGATED':
      return 'oosAlert.status.INVESTIGATED';
    case 'RESOLVED':
      return 'oosAlert.status.RESOLVED';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
