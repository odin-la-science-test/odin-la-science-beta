// ═══════════════════════════════════════════════════════════════════════════
// CELL CULTURE TYPES - Domain types for cell culture tracking module
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { CellCultureDtoStatus } from '@/api/generated/schemas';

/** Culture status — backend Prisma enum (drives alerts + default filter), sourced
 * from the generated contract (AgDR-0080), never re-typed by hand. The
 * getCultureStatusLabel switch guards label coverage against the generated enum. */
export type CultureStatus = CellCultureDtoStatus;

/**
 * Exhaustive helper for the i18n labels of CultureStatus.
 * CONVENTIONS.md §3 convention: no t(`prefix.${value}`) interpolation
 */
export function getCultureStatusLabel(status: CultureStatus, t: TFunction): string {
  switch (status) {
    case 'ACTIVE':
      return t('cellCulture.statusValues.ACTIVE');
    case 'ARCHIVED':
      return t('cellCulture.statusValues.ARCHIVED');
    case 'CONTAMINATED':
      return t('cellCulture.statusValues.CONTAMINATED');
    default: {
      const _exhaustive: never = status;
      return _exhaustive;
    }
  }
}

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CellCultureDto as CellCulture,
  CreateCellCultureDto as CreateCellCultureRequest,
  CreateCryoSampleDto as CreateCryoSampleRequest,
  CreateMediumChangeDto as CreateMediumChangeRequest,
  CreatePassageDto as CreatePassageRequest,
  CryoSampleDto as CryoSample,
  MediumChangeDto as MediumChange,
  PassageDto as Passage,
  UpdateCellCultureDto as UpdateCellCultureRequest,
  UpdateCryoSampleDto as UpdateCryoSampleRequest,
  UpdateMediumChangeDto as UpdateMediumChangeRequest,
  UpdatePassageDto as UpdatePassageRequest,
} from '@/api/generated/schemas';
