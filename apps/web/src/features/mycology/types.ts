// ═══════════════════════════════════════════════════════════════════════════
// MYCOLOGY TYPES - Domain-specific types
// ═══════════════════════════════════════════════════════════════════════════

import type { FungusCategory, FungusType } from '@/api/generated/enums';

export type { FungusCategory, FungusType } from '@/api/generated/enums';
export type { ApiCode } from '@/types/science';

// Domain shapes are the orval-generated contract types (AgDR-0080).
export type {
  CreateFungusDto as CreateFungusRequest,
  FungusDto as Fungus,
  IdentifyFungusDto as FungusProfile,
  UpdateFungusDto as UpdateFungusRequest,
} from '@/api/generated/schemas';

// ─── Badge variant maps (single source of truth) ───
// FungusType / FungusCategory → Badge variant. Consumed by the table config,
// the detail panel and the overview panel — do not re-declare per component.
export const FUNGUS_TYPE_BADGE_VARIANT: Record<string, 'yeast' | 'mold' | 'filamentous'> = {
  LEVURES: 'yeast',
  MOISISSURES: 'mold',
  CHAMPIGNONS_FILAMENTEUX: 'filamentous',
};

export const FUNGUS_CATEGORY_BADGE_VARIANT: Record<
  FungusCategory,
  'destructive' | 'success' | 'secondary'
> = {
  PATHOGENES: 'destructive',
  TOXIQUES: 'destructive',
  MEDICINAUX: 'success',
  COMESTIBLES: 'success',
  FERMENTATION: 'secondary',
  CULTURE: 'secondary',
  DIAGNOSTIC: 'secondary',
};

// ─── API Request params (client-side; the list endpoint takes no query) ───
export interface FungusSearchParams {
  query?: string;
  type?: FungusType;
  category?: FungusCategory;
  page?: number;
  size?: number;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}
