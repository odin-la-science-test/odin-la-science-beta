// ===============================================================================
// VALIDATION TYPES — derived from the truthful OpenAPI contract (AgDR-0080)
//
// `QualityValidation`/`Create…`/`Update…` alias the orval-generated DTOs, so a
// backend contract change surfaces as a TS error here and in every consumer
// (the AgDR-0080 fitness function). `status` is now an enum on the response DTO
// (was a bare `string` — annotated backend-side from the Prisma ValidationStatus).
// ===============================================================================

import type { ValidationDtoStatus } from '@/api/generated/schemas';

/** Validation status — Prisma enum, drives workflow logic */
export type ValidationStatus = ValidationDtoStatus;

export type {
  CreateValidationDto as CreateQualityValidationRequest,
  ValidationDto as QualityValidation,
  UpdateValidationDto as UpdateQualityValidationRequest,
} from '@/api/generated/schemas';

// Single source of truth for the validation status → badge colour policy.
// Consumed by both the table config and the detail panel — do not re-declare.
export const VALIDATION_STATUS_BADGE_VARIANT: Record<
  ValidationStatus,
  'warning' | 'success' | 'destructive'
> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'destructive',
};

export function getValidationStatusLabelKey(status: ValidationStatus): string {
  switch (status) {
    case 'PENDING':
      return 'validation.status.PENDING';
    case 'APPROVED':
      return 'validation.status.APPROVED';
    case 'REJECTED':
      return 'validation.status.REJECTED';
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}
