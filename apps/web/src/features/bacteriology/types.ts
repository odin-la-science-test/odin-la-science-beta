// ═══════════════════════════════════════════════════════════════════════════
// BACTERIOLOGY TYPES - Domain-specific types
// ═══════════════════════════════════════════════════════════════════════════

import type { TFunction } from 'i18next';

import type { BacterialMorphology, GramStatus } from '@/api/generated/enums';

export type { BacterialMorphology, GramStatus, HemolysisType } from '@/api/generated/enums';
export type { ApiCode } from '@/types/science';

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  BacteriumDto as Bacterium,
  IdentifyBacteriumDto as BiochemicalProfile,
  CreateBacteriumDto as CreateBacteriumRequest,
  UpdateBacteriumDto as UpdateBacteriumRequest,
} from '@/api/generated/schemas';

export type BiochemKey =
  | 'catalase'
  | 'oxydase'
  | 'coagulase'
  | 'lactose'
  | 'indole'
  | 'mannitol'
  | 'mobilite';

export function morphologyLabel(
  morpho: BacterialMorphology | null | undefined,
  t: TFunction,
): string {
  switch (morpho) {
    case 'COCCI':
      return t('scientific.morphology.cocci');
    case 'BACILLI':
      return t('scientific.morphology.bacilli');
    case 'SPIRAL':
      return t('scientific.morphology.spiral');
    case 'COCCOBACILLI':
      return t('scientific.morphology.coccobacilli');
    default:
      return '';
  }
}

export function biochemKeyLabel(key: BiochemKey, t: TFunction): string {
  switch (key) {
    case 'catalase':
      return t('bacteriology.catalase');
    case 'oxydase':
      return t('bacteriology.oxydase');
    case 'coagulase':
      return t('bacteriology.coagulase');
    case 'lactose':
      return t('bacteriology.lactose');
    case 'indole':
      return t('bacteriology.indole');
    case 'mannitol':
      return t('bacteriology.mannitol');
    case 'mobilite':
      return t('bacteriology.mobility');
  }
}

// ─── API Request params (client-side; the list endpoint takes no query) ───
export interface BacteriumSearchParams {
  query?: string;
  gram?: GramStatus;
  morpho?: BacterialMorphology;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}
