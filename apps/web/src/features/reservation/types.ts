// ═══════════════════════════════════════════════════════════════════════════
// RESERVATION TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `Reservation`/`Create…`/`Update…` alias the orval-generated DTOs, so a backend
// contract change surfaces as a TS error here and in every consumer (the
// AgDR-0080 fitness function). `equipmentName` is now part of the contract (the
// backend joins it from `equipmentId`) — previously the FE declared it but the
// backend never returned it, so every reservation view fell back to `#id`.
// ═══════════════════════════════════════════════════════════════════════════

import type { ReservationStatus } from '@/api/generated/enums';

export type { ReservationStatus } from '@/api/generated/enums';
export type {
  CreateReservationDto as CreateReservationRequest,
  ReservationDto as Reservation,
  UpdateReservationDto as UpdateReservationRequest,
} from '@/api/generated/schemas';

// Single source of truth for the reservation status → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const RESERVATION_STATUS_BADGE_VARIANT: Record<
  ReservationStatus,
  'warning' | 'success' | 'destructive'
> = {
  PENDING: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'destructive',
};

export function getReservationStatusLabelKey(status: ReservationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'reservation.status.PENDING';
    case 'CONFIRMED':
      return 'reservation.status.CONFIRMED';
    case 'CANCELLED':
      return 'reservation.status.CANCELLED';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
